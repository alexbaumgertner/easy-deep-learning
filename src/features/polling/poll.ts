import type { Payload } from 'payload'

import type { Source } from '@/payload-types'

import { adapterFor, TOPIC_KEYWORDS } from './config'
import { normalizeDoi, normalizeUrl } from './text'
import type { AdapterContext, PolledItem, SourceAdapter } from './types'

// Framework-free: the cron route and the int tests call it with their own fetch.

export type SourceReport = {
  key: string
  status: 'ok' | 'error' | 'skipped'
  found: number
  created: number
  error?: string
}

export type PollOptions = {
  fetch: AdapterContext['fetch']
  now?: Date
  /** First poll of a source looks this far back. */
  lookbackDays?: number
  /** Override adapter lookup (tests). */
  adapterFor?: (source: Source) => SourceAdapter | undefined
  /** Only these source keys (manual runs). */
  keys?: string[]
}

/** Case-insensitive stem match against TOPIC_KEYWORDS ("learn" matches "learning", "learners"). */
export function matchesTopic(item: Pick<PolledItem, 'title' | 'summary'>): boolean {
  const text = `${item.title} ${item.summary ?? ''}`.toLowerCase()
  return TOPIC_KEYWORDS.some((keyword) => text.includes(keyword))
}

async function isKnown(payload: Payload, url: string, doi: string | undefined): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: 'candidates',
    where: doi
      ? { or: [{ url: { equals: url } }, { doi: { equals: doi } }] }
      : { url: { equals: url } },
  })
  return totalDocs > 0
}

async function saveItems(payload: Payload, source: Source, items: PolledItem[]): Promise<number> {
  let created = 0
  const seen = new Set<string>()
  for (const item of items) {
    const url = normalizeUrl(item.url)
    if (!url || seen.has(url)) continue
    seen.add(url)
    const doi = normalizeDoi(item.doi)
    if (await isKnown(payload, url, doi)) continue
    try {
      await payload.create({
        collection: 'candidates',
        data: {
          title: item.title,
          url,
          doi,
          source: source.id,
          publishedAt: item.publishedAt,
          summary: item.summary,
          status: 'new',
        },
      })
      created++
    } catch (error) {
      // A parallel run inserted the same URL first: the unique index keeps one row.
      if (!(await isKnown(payload, url, doi))) throw error
    }
  }
  return created
}

/**
 * Polls every active source once. A failing source is reported and recorded on the source
 * (`lastError`); the others still run. Sources without an adapter are reported as skipped.
 */
export async function pollSources(payload: Payload, options: PollOptions): Promise<SourceReport[]> {
  const now = options.now ?? new Date()
  const lookback = (options.lookbackDays ?? 7) * 86_400_000
  const { docs: sources } = await payload.find({
    collection: 'sources',
    where: {
      active: { equals: true },
      ...(options.keys ? { key: { in: options.keys } } : {}),
    },
    limit: 500,
    depth: 0,
    sort: 'key',
  })

  const reports: SourceReport[] = []
  for (const source of sources) {
    const adapter = (options.adapterFor ?? adapterFor)(source)
    if (!adapter) {
      reports.push({ key: source.key, status: 'skipped', found: 0, created: 0 })
      continue
    }
    const since = source.lastPolledAt
      ? new Date(Math.min(Date.parse(source.lastPolledAt), now.getTime()) - 86_400_000)
      : new Date(now.getTime() - lookback)
    try {
      const all = await adapter(source, { fetch: options.fetch, since })
      const items = source.needsTopicFilter === 'no' ? all : all.filter(matchesTopic)
      const created = await saveItems(payload, source, items)
      await payload.update({
        collection: 'sources',
        id: source.id,
        data: { lastPolledAt: now.toISOString(), lastFound: created, lastError: null },
      })
      reports.push({ key: source.key, status: 'ok', found: items.length, created })
    } catch (error) {
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 300)
      await payload.update({
        collection: 'sources',
        id: source.id,
        data: { lastPolledAt: now.toISOString(), lastError: message },
      })
      reports.push({ key: source.key, status: 'error', found: 0, created: 0, error: message })
    }
  }
  return reports
}

/** `fetch` with a per-request timeout and an honest user agent, for the cron route. */
export function politeFetch(timeoutMs = 15_000): AdapterContext['fetch'] {
  return (url) =>
    fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'user-agent':
          'EasyDeepLearningBot/1.0 (+https://github.com/alexbaumgertner/easy-deep-learning)',
        accept:
          'application/rss+xml, application/atom+xml, application/json, text/xml;q=0.9, */*;q=0.5',
      },
      redirect: 'follow',
    })
}
