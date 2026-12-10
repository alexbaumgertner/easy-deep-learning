import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { parseCsv, parseSourcesCsv } from '@/features/sources/schema'

const HEADER =
  'id,section,subsection,name,rank_qs2027,lang,method,url,status,newest_item_seen,needs_topic_filter,fallback,notes'

describe('parseCsv', () => {
  it('handles quotes, doubled quotes, commas and CRLF', () => {
    expect(parseCsv('a,"b, c","say ""hi"""\r\n1,2,3\r\n\r\n')).toEqual([
      ['a', 'b, c', 'say "hi"'],
      ['1', '2', '3'],
    ])
  })
})

describe('parseSourcesCsv', () => {
  it('maps a row to collection fields', () => {
    const csv = `${HEADER}\nmit,universities,,MIT News,1,en,rss,https://news.mit.edu/rss/feed,ok,2026-12-06,yes,,"Main feed, filtered"\n`
    expect(parseSourcesCsv(csv)).toEqual({
      errors: [],
      sources: [
        {
          key: 'mit',
          section: 'universities',
          subsection: null,
          name: 'MIT News',
          rankQs: 1,
          lang: 'en',
          method: 'rss',
          url: 'https://news.mit.edu/rss/feed',
          status: 'ok',
          newestItemSeen: '2026-12-06T00:00:00.000Z',
          needsTopicFilter: 'yes',
          fallbackUrl: null,
          notes: 'Main feed, filtered',
        },
      ],
    })
  })

  it('reports and skips rows with an unknown method or an invalid URL, keeps the rest', () => {
    const csv = [
      HEADER,
      'good,platforms,,Good,,en,api,https://example.org/api,ok,,no,,',
      'bad-method,platforms,,Bad,,en,carrier-pigeon,https://example.org,ok,,no,,',
      'bad-url,platforms,,Bad,,en,rss,javascript:alert(1),ok,,no,,',
      'bad-fallback,platforms,,Bad,,en,rss,https://example.org,ok,,no,not a url,',
    ].join('\n')
    const { sources, errors } = parseSourcesCsv(csv)
    expect(sources.map((s) => s.key)).toEqual(['good'])
    expect(errors).toEqual([
      { line: 3, id: 'bad-method', fields: ['method'] },
      { line: 4, id: 'bad-url', fields: ['url'] },
      { line: 5, id: 'bad-fallback', fields: ['fallback'] },
    ])
  })

  it('accepts every row of the committed registry', () => {
    const { sources, errors } = parseSourcesCsv(readFileSync('data/sources-registry.csv', 'utf8'))
    expect(errors).toEqual([])
    expect(sources).toHaveLength(52)
    expect(new Set(sources.map((s) => s.key)).size).toBe(52)
  })
})
