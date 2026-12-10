import config from '@payload-config'
import type { SendEmailOptions } from 'payload'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { sendWeeklyDigest, type DigestDeps } from '@/features/digest/send'
import { unsubscribe } from '@/features/digest/service'
import { unsubscribeToken } from '@/features/digest/token'

let payload: Payload

const SECRET = 'int-test-secret-int-test-secret'
const NOW = new Date('2026-12-14T07:00:00Z')
const context = { disableRevalidate: true }

const clear = async () => {
  await payload.delete({ collection: 'digests', where: { id: { exists: true } } })
  await payload.delete({ collection: 'waitlist-signups', where: { id: { exists: true } } })
  await payload.delete({ collection: 'candidates', where: { id: { exists: true } } })
  await payload.delete({ collection: 'entries', where: { id: { exists: true } }, context })
}

async function addEntry(slug: string, publishedAt: string) {
  return payload.create({
    collection: 'entries',
    context,
    data: {
      title: `Entry ${slug}`,
      slug,
      rubric: 'research',
      evidenceLevel: 'B',
      tldr: 'Short.',
      sources: [{ citation: 'X (2026)', url: 'https://doi.org/10.1234/x', level: 'B' }],
      publishedAt,
      _status: 'published',
    },
  })
}

const subscribe = (email: string, locale: 'en' | 'ru' = 'en') =>
  payload.create({ collection: 'waitlist-signups', data: { email, source: 'digest', locale } })

function deps(overrides: Partial<DigestDeps> = {}) {
  const sent: SendEmailOptions[] = []
  return {
    sent,
    deps: {
      refusal: null,
      send: async (message: SendEmailOptions) => {
        sent.push(message)
      },
      translate: async (locale: string) => (key: string) => `${locale}:${key}`,
      siteName: 'EDL',
      siteUrl: 'https://edl.test',
      secret: SECRET,
      now: NOW,
      ...overrides,
    } satisfies DigestDeps,
  }
}

describe('weekly digest', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })
  beforeEach(clear)
  afterAll(async () => {
    await clear()
    await payload.destroy()
  })

  it('mails each subscriber once, in their locale, with entries and accepted picks', async () => {
    await addEntry('fresh', '2026-12-12T10:00:00Z')
    await addEntry('old', '2026-11-01T10:00:00Z')
    await payload.create({
      collection: 'candidates',
      data: { title: 'A pick', url: 'https://news.test/pick', status: 'accepted' },
    })
    await payload.create({
      collection: 'candidates',
      data: { title: 'Not a pick', url: 'https://news.test/no', status: 'triaged' },
    })
    await subscribe('en@example.com')
    await subscribe('ru@example.com', 'ru')
    const left = await subscribe('left@example.com')
    await payload.update({
      collection: 'waitlist-signups',
      id: left.id,
      data: { unsubscribedAt: '2026-12-01T00:00:00Z' },
    })

    const { sent, deps: d } = deps()
    expect(await sendWeeklyDigest(payload, d)).toEqual({
      status: 'sent',
      week: '2026-W51',
      recipients: 2,
      failed: 0,
    })
    expect(sent.map((m) => m.to).sort()).toEqual(['en@example.com', 'ru@example.com'])
    const ru = sent.find((m) => m.to === 'ru@example.com')
    expect(ru?.subject).toBe('ru:subject')
    expect(ru?.text).toContain('https://edl.test/ru/research/fresh')
    expect(ru?.text).toContain('https://edl.test/ru/unsubscribe?token=')
    expect(ru?.text).toContain('A pick')
    expect(ru?.text).not.toContain('old')
    expect(ru?.text).not.toContain('Not a pick')
    const en = sent.find((m) => m.to === 'en@example.com')
    expect(en?.text).toContain('https://edl.test/research/fresh')

    // Same week again: nobody gets it twice.
    const again = deps()
    expect(await sendWeeklyDigest(payload, again.deps)).toEqual({
      status: 'already_sent',
      week: '2026-W51',
    })
    expect(again.sent).toHaveLength(0)
    const { docs } = await payload.find({ collection: 'digests' })
    expect(docs).toMatchObject([
      { week: '2026-W51', status: 'sent', recipients: 2, entries: 1, picks: 1 },
    ])
  })

  it('sends nothing when there is nothing new', async () => {
    await addEntry('old', '2026-11-01T10:00:00Z')
    await subscribe('en@example.com')
    const { sent, deps: d } = deps()
    expect(await sendWeeklyDigest(payload, d)).toEqual({ status: 'nothing_new', week: '2026-W51' })
    expect(sent).toHaveLength(0)
    expect((await payload.count({ collection: 'digests' })).totalDocs).toBe(0)
  })

  it('sends nothing and records nothing when the mail gate refuses', async () => {
    await addEntry('fresh', '2026-12-12T10:00:00Z')
    await subscribe('en@example.com')
    const { sent, deps: d } = deps({ refusal: 'preview_deployment' })
    expect(await sendWeeklyDigest(payload, d)).toEqual({
      status: 'refused',
      week: '2026-W51',
      reason: 'preview_deployment',
    })
    expect(sent).toHaveLength(0)
    expect((await payload.count({ collection: 'digests' })).totalDocs).toBe(0)
  })

  it('unsubscribes with a valid token only', async () => {
    const signup = await subscribe('en@example.com')
    const token = unsubscribeToken(signup.id, SECRET)
    expect(await unsubscribe(payload, token.slice(0, -2) + 'xx', SECRET)).toBe(false)
    expect(await unsubscribe(payload, unsubscribeToken(signup.id + 1000, SECRET), SECRET)).toBe(
      false,
    )
    let doc = await payload.findByID({ collection: 'waitlist-signups', id: signup.id })
    expect(doc.unsubscribedAt ?? null).toBeNull()

    expect(await unsubscribe(payload, token, SECRET)).toBe(true)
    doc = await payload.findByID({ collection: 'waitlist-signups', id: signup.id })
    expect(doc.unsubscribedAt).toBeTruthy()
    expect(await unsubscribe(payload, token, SECRET)).toBe(true)
  })

  it('keeps digests admin-only', async () => {
    await expect(payload.find({ collection: 'digests', overrideAccess: false })).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'digests',
        data: { week: '2026-W01', status: 'sent' },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })
})
