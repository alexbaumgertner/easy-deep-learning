import type { Payload, SendEmailOptions } from 'payload'

import { locales } from '@/i18n/locales'
import type { MailRefusal } from '@/lib/mail-gate'

import { digestEmail, isoWeek, recentEntries, recentPicks, type Translate } from './build'
import { unsubscribeToken } from './token'

// Framework-free: the cron route passes the mail gate, translations and secrets in.

type Locale = (typeof locales)[number]

export type DigestOutcome =
  | { status: 'sent'; week: string; recipients: number; failed: number }
  | { status: 'already_sent' | 'nothing_new'; week: string }
  | { status: 'refused'; week: string; reason: MailRefusal }

export type DigestDeps = {
  /** Why mail may not go out (preview, sandbox sender, no provider), or null. Checked before anything is recorded. */
  refusal: MailRefusal | null
  send: (message: SendEmailOptions) => Promise<unknown>
  translate: (locale: Locale) => Promise<Translate>
  siteName: string
  siteUrl: string
  secret: string
  now?: Date
}

const isUniqueViolation = (error: unknown) =>
  error instanceof Error && /unique|duplicate|already/i.test(error.message)

/** Sends this ISO week's digest once to every subscriber who has not unsubscribed. */
export async function sendWeeklyDigest(payload: Payload, deps: DigestDeps): Promise<DigestOutcome> {
  const now = deps.now ?? new Date()
  const week = isoWeek(now)

  const done = await payload.count({ collection: 'digests', where: { week: { equals: week } } })
  if (done.totalDocs > 0) return { status: 'already_sent', week }

  const picks = await recentPicks(payload, now)
  const entries = Object.fromEntries(
    await Promise.all(
      locales.map(async (locale) => [
        locale,
        await recentEntries(payload, { locale, now, siteUrl: deps.siteUrl }),
      ]),
    ),
  ) as Record<Locale, Awaited<ReturnType<typeof recentEntries>>>
  const entryCount = entries.en.length
  if (entryCount === 0 && picks.length === 0) return { status: 'nothing_new', week }
  if (deps.refusal) return { status: 'refused', week, reason: deps.refusal }

  // Claim the week first: the unique index makes a parallel or repeated run stop here.
  let record: { id: number }
  try {
    record = await payload.create({
      collection: 'digests',
      data: { week, status: 'sending', entries: entryCount, picks: picks.length },
    })
  } catch (error) {
    if (isUniqueViolation(error)) return { status: 'already_sent', week }
    throw error
  }

  const { docs: subscribers } = await payload.find({
    collection: 'waitlist-signups',
    where: { unsubscribedAt: { exists: false } },
    limit: 0,
    pagination: false,
    depth: 0,
  })
  const translators = new Map<Locale, Translate>()
  let recipients = 0
  let failed = 0
  for (const subscriber of subscribers) {
    const locale: Locale = subscriber.locale === 'ru' ? 'ru' : 'en'
    const t = translators.get(locale) ?? (await deps.translate(locale))
    translators.set(locale, t)
    const prefix = locale === 'en' ? '' : `/${locale}`
    const unsubscribeUrl = `${deps.siteUrl}${prefix}/unsubscribe?token=${unsubscribeToken(subscriber.id, deps.secret)}`
    try {
      await deps.send({
        to: subscriber.email,
        ...digestEmail({
          t,
          siteName: deps.siteName,
          entries: entries[locale],
          picks,
          unsubscribeUrl,
        }),
        headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` },
      })
      recipients++
    } catch (error) {
      failed++
      console.error('[digest] send failed', error instanceof Error ? error.message : error)
    }
  }
  await payload.update({
    collection: 'digests',
    id: record.id,
    data: { status: 'sent', recipients, failed },
  })
  return { status: 'sent', week, recipients, failed }
}
