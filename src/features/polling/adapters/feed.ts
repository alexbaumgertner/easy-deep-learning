import { isoDate, plainText } from '../text'
import type { PolledItem, SourceAdapter } from '../types'

// RSS 2.0 and Atom without an XML library: feeds are flat, and we only read a few tags per item.

const block = (xml: string, tag: string) =>
  [...xml.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'gi'))].map(
    (m) => m[1] ?? '',
  )

const first = (xml: string, tags: string[]) => {
  for (const tag of tags) {
    const [value] = block(xml, tag)
    if (value !== undefined) return value
  }
  return undefined
}

function atomLink(entry: string): string | undefined {
  const links = [...entry.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1] ?? '')
  const pick = links.find((attrs) => !/rel=["'](?!alternate)/i.test(attrs)) ?? links[0]
  return pick?.match(/href=["']([^"']+)["']/i)?.[1]
}

/** Parses RSS `<item>` or Atom `<entry>` elements. Throws when the document is neither. */
export function parseFeed(xml: string): PolledItem[] {
  if (!/<(rss|feed|rdf:RDF)\b/i.test(xml)) throw new Error('not an RSS or Atom feed')
  const isAtom = /<feed\b/i.test(xml)
  const elements = block(xml, isAtom ? 'entry' : 'item')
  return elements.flatMap((element) => {
    const title = plainText(first(element, ['title']), 300)
    const rawLink = isAtom ? atomLink(element) : plainText(first(element, ['link', 'guid']), 2000)
    const url = plainText(rawLink, 2000)
    if (!title || !url) return []
    return [
      {
        title,
        url,
        publishedAt: isoDate(
          plainText(first(element, ['pubDate', 'published', 'updated', 'dc:date']), 100),
        ),
        summary: plainText(
          first(element, ['description', 'summary', 'content', 'content:encoded']),
        ),
      },
    ]
  })
}

export const feedAdapter: SourceAdapter = async (source, { fetch, since }) => {
  const response = await fetch(source.url)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return parseFeed(await response.text()).filter(
    (item) => !item.publishedAt || new Date(item.publishedAt) >= since,
  )
}
