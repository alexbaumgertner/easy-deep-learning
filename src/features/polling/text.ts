// Small text helpers shared by adapters. Framework-free.

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
}

function decodeOnce(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const value =
        code[1]?.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(value) && value > 0 && value < 0x110000
        ? String.fromCodePoint(value)
        : match
    }
    return NAMED[code.toLowerCase()] ?? match
  })
}

/** Decodes entities (twice: some feeds double-escape, e.g. `&amp;#39;`), strips tags, collapses spaces. */
export function plainText(raw: string | undefined, maxLength = 1000): string {
  if (!raw) return ''
  const stripped = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, ' ')
  const text = decodeOnce(decodeOnce(stripped)).replace(/\s+/g, ' ').trim()
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text
}

const TRACKING = /^(utm_[a-z]+|fbclid|gclid|mc_cid|mc_eid|ref|cmpid)$/i

/** Canonical form for dedupe: https, no tracking params, no hash, no trailing slash. Null for non-http. */
export function normalizeUrl(raw: string): string | null {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  url.protocol = 'https:'
  url.hash = ''
  url.hostname = url.hostname.replace(/^www\./, '')
  for (const key of [...url.searchParams.keys()])
    if (TRACKING.test(key)) url.searchParams.delete(key)
  url.searchParams.sort()
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '')
  const text = url.toString()
  return url.pathname === '/' && !url.search ? text.replace(/\/$/, '') : text
}

/** `https://doi.org/10.1/ABC` or `10.1/abc` → `10.1/abc`. */
export function normalizeDoi(raw: string | undefined | null): string | undefined {
  const match = raw?.trim().match(/10\.\d{4,9}\/\S+/)
  return match ? match[0].toLowerCase() : undefined
}

/** ISO string or undefined for an unparseable date. */
export function isoDate(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const time = Date.parse(raw.trim())
  return Number.isNaN(time) ? undefined : new Date(time).toISOString()
}
