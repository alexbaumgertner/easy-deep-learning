import type { Source } from '@/payload-types'

/** One item an adapter found. `url` is required; `doi` lets API sources dedupe across mirrors. */
export type PolledItem = {
  title: string
  url: string
  publishedAt?: string
  summary?: string
  doi?: string
}

export type AdapterContext = {
  /** Injected so tests use fixtures and the cron route can add timeouts. */
  fetch: (url: string) => Promise<Response>
  /** Items older than this are ignored. */
  since: Date
}

/** One module per source method (or API host). Throws on transport or parse errors; the poller reports them. */
export type SourceAdapter = (source: Source, ctx: AdapterContext) => Promise<PolledItem[]>
