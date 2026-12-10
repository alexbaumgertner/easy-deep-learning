// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { parseFeed } from '@/features/polling/adapters/feed'
import {
  crossrefAdapter,
  ericAdapter,
  openAlexAdapter,
} from '@/features/polling/adapters/scholarly'
import { adapterFor } from '@/features/polling/config'
import { matchesTopic } from '@/features/polling/poll'
import { normalizeDoi, normalizeUrl, plainText } from '@/features/polling/text'
import type { Source } from '@/payload-types'

const source = { key: 'x', url: 'https://example.org/feed' } as Source
const since = new Date('2026-12-01T00:00:00Z')
const fixture = (body: unknown) => {
  const urls: string[] = []
  const fetch = async (url: string) => {
    urls.push(url)
    return new Response(typeof body === 'string' ? body : JSON.stringify(body))
  }
  return { fetch, urls }
}

describe('text helpers', () => {
  it('normalizes URLs for dedupe', () => {
    expect(normalizeUrl('http://www.Example.org/a/?utm_source=x&b=2&a=1#top')).toBe(
      'https://example.org/a?a=1&b=2',
    )
    expect(normalizeUrl('https://example.org/')).toBe('https://example.org')
    expect(normalizeUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeUrl('not a url')).toBeNull()
  })

  it('extracts DOIs', () => {
    expect(normalizeDoi('https://doi.org/10.1037/A0026838')).toBe('10.1037/a0026838')
    expect(normalizeDoi('no doi')).toBeUndefined()
  })

  it('decodes double-escaped entities, CDATA and tags', () => {
    expect(plainText('<![CDATA[<p>It&amp;#39;s &lt;new&gt;</p>]]>')).toBe("It's <new>")
  })
})

describe('parseFeed', () => {
  it('reads RSS items', () => {
    const xml = `<?xml version="1.0"?><rss><channel><title>News</title>
      <item><title>Students &amp; memory</title><link>https://news.example.edu/a?utm_medium=rss</link>
      <pubDate>Tue, 08 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<p>Short</p>]]></description></item>
      <item><title></title><link>https://news.example.edu/empty</link></item></channel></rss>`
    expect(parseFeed(xml)).toEqual([
      {
        title: 'Students & memory',
        url: 'https://news.example.edu/a?utm_medium=rss',
        publishedAt: '2026-12-08T10:00:00.000Z',
        summary: 'Short',
      },
    ])
  })

  it('reads Atom entries and prefers the alternate link', () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">Spacing works</title>
      <link rel="self" href="https://x.example/self"/><link rel="alternate" href="https://x.example/post"/>
      <updated>2026-12-05T00:00:00Z</updated><summary>Why</summary></entry></feed>`
    expect(parseFeed(xml)).toMatchObject([
      { title: 'Spacing works', url: 'https://x.example/post', summary: 'Why' },
    ])
  })

  it('throws on HTML or garbage', () => {
    expect(() => parseFeed('<html><body>Moved</body></html>')).toThrow(/not an RSS or Atom/)
  })
})

describe('scholarly adapters', () => {
  it('OpenAlex: filters by ISSN and date, links DOIs', async () => {
    const { fetch, urls } = fixture({
      results: [
        {
          id: 'https://openalex.org/W1',
          doi: 'https://doi.org/10.1234/ABC',
          title: 'Retrieval',
          publication_date: '2026-12-02',
        },
        { id: 'https://openalex.org/W2', doi: null, title: null },
      ],
    })
    const items = await openAlexAdapter(['0959-4752', '1040-726X'])(source, { fetch, since })
    expect(decodeURIComponent(urls[0] ?? '')).toContain(
      'primary_location.source.issn:0959-4752|1040-726X,from_publication_date:2026-12-01',
    )
    expect(items).toEqual([
      {
        title: 'Retrieval',
        url: 'https://doi.org/10.1234/abc',
        doi: '10.1234/abc',
        publishedAt: '2026-12-02T00:00:00.000Z',
      },
    ])
  })

  it('Crossref: one request per ISSN, abstract as plain text', async () => {
    const { fetch, urls } = fixture({
      message: {
        items: [
          {
            DOI: '10.5678/X',
            title: ['Load'],
            abstract: '<jats:p>Abstract</jats:p>',
            published: { 'date-parts': [[2026, 12, 3]] },
          },
        ],
      },
    })
    const items = await crossrefAdapter(['a', 'b'])(source, { fetch, since })
    expect(urls).toHaveLength(2)
    expect(items[0]).toEqual({
      title: 'Load',
      url: 'https://doi.org/10.5678/x',
      doi: '10.5678/x',
      summary: 'Abstract',
      publishedAt: '2026-12-03T00:00:00.000Z',
    })
  })

  it('ERIC: builds record links', async () => {
    const { fetch } = fixture({
      response: { docs: [{ id: 'EJ1', title: 'Adults online', publicationdateyear: 2026 }] },
    })
    const items = await ericAdapter(['q'])(source, { fetch, since })
    expect(items).toEqual([
      {
        title: 'Adults online',
        url: 'https://eric.ed.gov/?id=EJ1',
        summary: undefined,
        publishedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
  })

  it('rejects an unexpected API shape and HTTP errors', async () => {
    await expect(
      openAlexAdapter(['x'])(source, { ...fixture({ nope: 1 }), since }),
    ).rejects.toThrow()
    const failing = async () => new Response('down', { status: 503 })
    await expect(ericAdapter(['q'])(source, { fetch: failing, since })).rejects.toThrow('HTTP 503')
  })
})

describe('adapter registry', () => {
  it('maps methods and API keys, and leaves scrape/manual without an adapter', () => {
    expect(adapterFor({ method: 'rss', key: 'mit' })).toBeDefined()
    expect(adapterFor({ method: 'atom', key: 'eth' })).toBeDefined()
    expect(adapterFor({ method: 'api', key: 'openalex' })).toBeDefined()
    expect(adapterFor({ method: 'api', key: 'unknown-api' })).toBeUndefined()
    expect(adapterFor({ method: 'scrape', key: 'imperial' })).toBeUndefined()
  })

  it('topic filter matches learning words in English and Russian', () => {
    expect(matchesTopic({ title: 'How students learn maths' })).toBe(true)
    expect(matchesTopic({ title: 'Новое исследование', summary: 'об обучении взрослых' })).toBe(
      true,
    )
    expect(matchesTopic({ title: 'New telescope image of Mars' })).toBe(false)
  })
})

describe('/api/cron/poll', () => {
  it('fails closed on Vercel without the secret', async () => {
    const env = { ...process.env }
    process.env.VERCEL_ENV = 'production'
    delete process.env.CRON_SECRET
    // src/lib/env.ts parses at import time; the route must answer before touching the database.
    process.env.DATABASE_URL ??= 'postgresql://unused@127.0.0.1:5432/unused'
    process.env.PAYLOAD_SECRET ??= 'unit-test-secret-unit-test-secret'
    try {
      const { GET } = await import('@/app/api/cron/poll/route')
      const response = await GET(new Request('http://localhost/api/cron/poll'))
      expect(response.status).toBe(401)
    } finally {
      process.env = env
    }
  })
})
