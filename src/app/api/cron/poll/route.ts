import { NextResponse } from 'next/server'

import { pollSources, politeFetch } from '@/features/polling/poll'
import { cronAuthorized } from '@/lib/cron-auth'
import { getPayloadClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'
// ~50 sources, 15 s timeout each in the worst case: sequential polling needs the long limit.
export const maxDuration = 300

const NO_STORE = { 'Cache-Control': 'no-store' }

/** Daily source poll (Vercel Cron, `vercel.json`). Story 011; triage runs after it (story 012). */
export async function GET(request: Request) {
  if (!cronAuthorized(request, process.env)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE })
  }
  const payload = await getPayloadClient()
  const reports = await pollSources(payload, { fetch: politeFetch() })
  const count = (status: string) => reports.filter((r) => r.status === status).length
  return NextResponse.json(
    {
      ok: true,
      created: reports.reduce((sum, r) => sum + r.created, 0),
      sources: { ok: count('ok'), error: count('error'), skipped: count('skipped') },
      reports,
    },
    { headers: NO_STORE },
  )
}
