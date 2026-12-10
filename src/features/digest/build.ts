import type { Payload } from 'payload'

import { defaultLocale, type locales } from '@/i18n/locales'

// Framework-free: what goes into one week's digest and how it reads. Copy comes in as `t`
// (messages/<locale>.json → DigestEmail), so the route decides how to translate.

type Locale = (typeof locales)[number]
export type Translate = (key: string, values?: Record<string, string | number>) => string

export type DigestEntry = { title: string; tldr: string; level: string; url: string }
export type DigestPick = { title: string; url: string; source?: string }

const DAY = 24 * 60 * 60 * 1000

/** ISO-8601 week of `date` in UTC, e.g. `2026-W50`. */
export function isoWeek(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1)
  const week = Math.ceil(((d.getTime() - yearStart) / DAY + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

/** Entries published in the last 7 days (public read), in `locale` with English fallback. */
export async function recentEntries(
  payload: Payload,
  { locale, now, siteUrl }: { locale: Locale; now: Date; siteUrl: string },
): Promise<DigestEntry[]> {
  const since = new Date(now.getTime() - 7 * DAY).toISOString()
  const { docs } = await payload.find({
    collection: 'entries',
    where: { publishedAt: { greater_than_equal: since, less_than_equal: now.toISOString() } },
    sort: '-publishedAt',
    limit: 20,
    locale,
    fallbackLocale: defaultLocale,
    depth: 0,
    overrideAccess: false,
  })
  const prefix = locale === defaultLocale ? '' : `/${locale}`
  return docs.map((entry) => ({
    title: entry.title,
    tldr: entry.tldr,
    level: entry.evidenceLevel,
    url: `${siteUrl}${prefix}/${entry.rubric}/${entry.slug}`,
  }))
}

/** Candidates the editor accepted in the last 7 days (system read: candidates are admin-only). */
export async function recentPicks(payload: Payload, now: Date): Promise<DigestPick[]> {
  const since = new Date(now.getTime() - 7 * DAY).toISOString()
  const { docs } = await payload.find({
    collection: 'candidates',
    where: { status: { equals: 'accepted' }, updatedAt: { greater_than_equal: since } },
    sort: '-updatedAt',
    limit: 20,
    depth: 1,
  })
  return docs
    .filter((pick) => /^https?:\/\//.test(pick.url))
    .map((pick) => ({
      title: pick.title,
      url: pick.url,
      source: typeof pick.source === 'object' ? pick.source?.name : undefined,
    }))
}

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Subject, text and HTML of one subscriber's digest. */
export function digestEmail({
  t,
  siteName,
  entries,
  picks,
  unsubscribeUrl,
}: {
  t: Translate
  siteName: string
  entries: DigestEntry[]
  picks: DigestPick[]
  unsubscribeUrl: string
}) {
  const subject = t('subject', { site: siteName, count: entries.length + picks.length })
  const text: string[] = [t('intro'), '']
  const html: string[] = [
    '<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.55;color:#1b1a17;max-width:36rem">',
    `<p style="margin:0 0 1rem;font-weight:600">${escape(siteName)}</p>`,
    `<p style="margin:0 0 1.25rem">${escape(t('intro'))}</p>`,
  ]
  if (entries.length) {
    text.push(t('entriesTitle'), '')
    html.push(`<h2 style="font-size:17px;margin:1.5rem 0 .5rem">${escape(t('entriesTitle'))}</h2>`)
    for (const e of entries) {
      const level = t('level', { level: e.level })
      text.push(`[${level}] ${e.title}`, e.tldr, e.url, '')
      html.push(
        `<p style="margin:0 0 1rem"><strong>[${escape(level)}]</strong> <a href="${escape(e.url)}">${escape(e.title)}</a><br>${escape(e.tldr)}</p>`,
      )
    }
  }
  if (picks.length) {
    text.push(t('picksTitle'), t('picksNote'), '')
    html.push(
      `<h2 style="font-size:17px;margin:1.5rem 0 .25rem">${escape(t('picksTitle'))}</h2>`,
      `<p style="margin:0 0 .75rem;font-size:13px;color:#6b675e">${escape(t('picksNote'))}</p>`,
    )
    for (const p of picks) {
      const source = p.source ? ` (${p.source})` : ''
      text.push(`${p.title}${source}`, p.url, '')
      html.push(
        `<p style="margin:0 0 .75rem"><a href="${escape(p.url)}">${escape(p.title)}</a>${escape(source)}</p>`,
      )
    }
  }
  text.push('--', t('footer'), `${t('unsubscribe')}: ${unsubscribeUrl}`)
  html.push(
    `<p style="margin:1.75rem 0 0;font-size:13px;color:#6b675e">${escape(t('footer'))} <a href="${escape(unsubscribeUrl)}">${escape(t('unsubscribe'))}</a></p>`,
    '</div>',
  )
  return { subject, text: text.join('\n'), html: html.join('') }
}
