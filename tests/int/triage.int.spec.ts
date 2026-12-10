import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { RetryLater, type Classify } from '@/features/triage/schema'
import { triageCandidates } from '@/features/triage/triage'

let payload: Payload

const NOW = new Date('2026-12-10T05:30:00Z')
const valid = { relevance: 72, rubric: 'research', level: 'B', summary: 'A classroom study.' }

const clear = () => payload.delete({ collection: 'candidates', where: { id: { exists: true } } })

async function addCandidate(title: string) {
  return payload.create({
    collection: 'candidates',
    data: { title, status: 'new', url: `https://example.org/${encodeURIComponent(title)}` },
  })
}

const byTitle =
  (answers: Record<string, unknown>): Classify =>
  async ({ title }) => {
    const answer = answers[title]
    if (answer instanceof Error) throw answer
    return answer
  }

describe('AI triage', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })
  beforeEach(clear)
  afterAll(async () => {
    await clear()
    await payload.destroy()
  })

  it('stores the suggestion and marks the candidate triaged', async () => {
    const candidate = await addCandidate('Spacing')
    const report = await triageCandidates(payload, {
      classify: byTitle({ Spacing: valid }),
      limit: 10,
      now: NOW,
    })
    expect(report).toEqual({ triaged: 1, failed: 0 })
    const doc = await payload.findByID({ collection: 'candidates', id: candidate.id })
    expect(doc).toMatchObject({
      status: 'triaged',
      relevance: 72,
      suggestedRubric: 'research',
      suggestedLevel: 'B',
      aiSummary: 'A classroom study.',
      triagedAt: NOW.toISOString(),
    })
    expect(doc.triageError ?? null).toBeNull()
  })

  it('keeps invalid output as `new` with an error and goes on with the rest', async () => {
    const bad = await addCandidate('Bad')
    const broken = await addCandidate('Broken')
    const good = await addCandidate('Good')
    const report = await triageCandidates(payload, {
      classify: byTitle({
        Bad: { ...valid, relevance: 250 },
        Broken: new Error('rate limited'),
        Good: valid,
      }),
      limit: 10,
      now: NOW,
    })
    expect(report).toEqual({ triaged: 1, failed: 2 })

    const badDoc = await payload.findByID({ collection: 'candidates', id: bad.id })
    expect(badDoc).toMatchObject({ status: 'new', triageError: 'invalid output: relevance' })
    expect(badDoc.relevance ?? null).toBeNull()
    const brokenDoc = await payload.findByID({ collection: 'candidates', id: broken.id })
    expect(brokenDoc).toMatchObject({ status: 'new', triageError: 'rate limited' })
    const goodDoc = await payload.findByID({ collection: 'candidates', id: good.id })
    expect(goodDoc.status).toBe('triaged')
  })

  it('does not retry failed candidates and respects the limit', async () => {
    await addCandidate('Fails')
    await triageCandidates(payload, {
      classify: byTitle({ Fails: new Error('boom') }),
      limit: 10,
    })
    await addCandidate('One')
    await addCandidate('Two')
    const seen: string[] = []
    const report = await triageCandidates(payload, {
      classify: async ({ title }) => {
        seen.push(title)
        return valid
      },
      limit: 1,
    })
    expect(report).toEqual({ triaged: 1, failed: 0 })
    expect(seen).toEqual(['One'])
  })

  it('stops on a temporary API error and leaves the rest for the next run', async () => {
    const first = await addCandidate('First')
    await addCandidate('Second')
    const report = await triageCandidates(payload, {
      classify: async () => {
        throw new RetryLater('HTTP 429')
      },
      limit: 10,
    })
    expect(report).toEqual({ triaged: 0, failed: 0, stopped: 'HTTP 429' })
    const doc = await payload.findByID({ collection: 'candidates', id: first.id })
    expect(doc.status).toBe('new')
    expect(doc.triageError ?? null).toBeNull()
  })

  it('leaves candidates the editor already handled alone', async () => {
    const accepted = await addCandidate('Accepted')
    await payload.update({
      collection: 'candidates',
      id: accepted.id,
      data: { status: 'accepted' },
    })
    const seen: string[] = []
    await triageCandidates(payload, {
      classify: async ({ title }) => {
        seen.push(title)
        return valid
      },
      limit: 10,
    })
    expect(seen).toEqual([])
  })
})
