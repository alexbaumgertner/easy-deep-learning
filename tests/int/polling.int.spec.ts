import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { pollSources } from '@/features/polling/poll'
import type { PolledItem, SourceAdapter } from '@/features/polling/types'
import type { Source } from '@/payload-types'

let payload: Payload

const NOW = new Date('2026-12-10T05:00:00Z')
const noFetch = async () => {
  throw new Error('network is not used in this test')
}

async function addSource(key: string, data: Partial<Source> = {}) {
  return payload.create({
    collection: 'sources',
    data: {
      key,
      name: key,
      section: 'universities',
      lang: 'en',
      method: 'rss',
      url: `https://${key}.example.edu/feed`,
      status: 'ok',
      needsTopicFilter: 'no',
      ...data,
    },
  })
}

const items =
  (...list: PolledItem[]): SourceAdapter =>
  async () =>
    list

const clear = async () => {
  await payload.delete({ collection: 'candidates', where: { id: { exists: true } } })
  await payload.delete({ collection: 'sources', where: { id: { exists: true } } })
}

describe('source polling', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })
  beforeEach(clear)
  afterAll(async () => {
    await clear()
    await payload.destroy()
  })

  it('stores new items as candidates and records the poll on the source', async () => {
    const source = await addSource('mit')
    const adapter = items(
      {
        title: 'Spacing',
        url: 'https://news.mit.edu/spacing?utm_source=rss',
        publishedAt: '2026-12-09T00:00:00.000Z',
      },
      { title: 'Spacing again', url: 'https://www.news.mit.edu/spacing/' },
    )
    const [report] = await pollSources(payload, {
      fetch: noFetch,
      now: NOW,
      adapterFor: () => adapter,
    })
    expect(report).toEqual({ key: 'mit', status: 'ok', found: 2, created: 1 })

    const { docs } = await payload.find({ collection: 'candidates', depth: 0 })
    expect(docs).toMatchObject([
      { title: 'Spacing', url: 'https://news.mit.edu/spacing', status: 'new', source: source.id },
    ])
    const updated = await payload.findByID({ collection: 'sources', id: source.id })
    expect(updated).toMatchObject({
      lastPolledAt: NOW.toISOString(),
      lastFound: 1,
      lastError: null,
    })
  })

  it('does not duplicate on the next run, by URL or by DOI', async () => {
    await addSource('openalex', { method: 'api' })
    const first = items({ title: 'Load', url: 'https://doi.org/10.1234/abc', doi: '10.1234/ABC' })
    const second = items(
      { title: 'Load', url: 'https://doi.org/10.1234/abc' },
      {
        title: 'Load (publisher copy)',
        url: 'https://publisher.example/load',
        doi: 'https://doi.org/10.1234/abc',
      },
    )
    await pollSources(payload, { fetch: noFetch, now: NOW, adapterFor: () => first })
    const [report] = await pollSources(payload, {
      fetch: noFetch,
      now: NOW,
      adapterFor: () => second,
    })
    expect(report?.created).toBe(0)
    expect((await payload.count({ collection: 'candidates' })).totalDocs).toBe(1)
  })

  it('keeps polling when one source fails and records the error', async () => {
    const broken = await addSource('broken')
    await addSource('working')
    const reports = await pollSources(payload, {
      fetch: noFetch,
      now: NOW,
      adapterFor: (source) =>
        source.key === 'broken'
          ? async () => {
              throw new Error('HTTP 503')
            }
          : items({ title: 'Ok', url: 'https://working.example.edu/ok' }),
    })
    expect(reports).toEqual([
      { key: 'broken', status: 'error', found: 0, created: 0, error: 'HTTP 503' },
      { key: 'working', status: 'ok', found: 1, created: 1 },
    ])
    expect((await payload.findByID({ collection: 'sources', id: broken.id })).lastError).toBe(
      'HTTP 503',
    )
  })

  it('applies the topic filter, skips sources without an adapter and inactive sources', async () => {
    await addSource('general', { needsTopicFilter: 'yes' })
    await addSource('scraped', { method: 'scrape' })
    await addSource('off', { active: false })
    const reports = await pollSources(payload, {
      fetch: noFetch,
      now: NOW,
      adapterFor: (source) =>
        source.method === 'scrape'
          ? undefined
          : items(
              { title: 'How adults learn languages', url: 'https://general.example.edu/a' },
              { title: 'New stadium opens', url: 'https://general.example.edu/b' },
            ),
    })
    expect(reports).toEqual([
      { key: 'general', status: 'ok', found: 1, created: 1 },
      { key: 'scraped', status: 'skipped', found: 0, created: 0 },
    ])
  })

  it('asks the adapter only for items since the last poll', async () => {
    await addSource('mit', { lastPolledAt: '2026-12-09T05:00:00.000Z' })
    let since: Date | undefined
    await pollSources(payload, {
      fetch: noFetch,
      now: NOW,
      adapterFor: () => async (_source, ctx) => {
        since = ctx.since
        return []
      },
    })
    expect(since?.toISOString()).toBe('2026-12-08T05:00:00.000Z')
  })

  it('refuses anonymous reads and writes of candidates', async () => {
    await expect(
      payload.find({ collection: 'candidates', overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'candidates',
        overrideAccess: false,
        data: { title: 'x', url: 'https://x.example/x', status: 'new' },
      }),
    ).rejects.toThrow()
  })
})
