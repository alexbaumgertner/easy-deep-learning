import { NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'

import { siteConfig } from '@/config/site'
import { sendWeeklyDigest } from '@/features/digest/send'
import { cronAuthorized } from '@/lib/cron-auth'
import { env } from '@/lib/env'
import { mailRefusal, sendMail } from '@/lib/mail-gate'
import { getPayloadClient } from '@/lib/payload'
import { siteUrl } from '@/lib/site-url'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

const NO_STORE = { 'Cache-Control': 'no-store' }

/** Weekly digest (Vercel Cron, `vercel.json`, Mondays). Story 013. */
export async function GET(request: Request) {
  if (!cronAuthorized(request, process.env)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE })
  }
  const payload = await getPayloadClient()
  const outcome = await sendWeeklyDigest(payload, {
    refusal:
      mailRefusal('general', process.env) ?? (env.RESEND_API_KEY ? null : 'no_email_provider'),
    send: async (message) => {
      const result = await sendMail(payload, 'general', message)
      if (!result.sent) throw new Error(result.reason)
    },
    translate: async (locale) => {
      const t = await getTranslations({ locale, namespace: 'DigestEmail' })
      return (key, values) => t(key as Parameters<typeof t>[0], values)
    },
    siteName: siteConfig.name,
    siteUrl: siteUrl(),
    secret: env.PAYLOAD_SECRET,
  })
  return NextResponse.json({ ok: true, ...outcome }, { headers: NO_STORE })
}
