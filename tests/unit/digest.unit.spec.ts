// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

import { digestEmail, isoWeek } from '@/features/digest/build'
import { unsubscribeToken, verifyUnsubscribeToken } from '@/features/digest/token'

const SECRET = 'unit-test-secret-unit-test-secret'
const t = (key: string, values?: Record<string, string | number>) =>
  values ? `${key}:${JSON.stringify(values)}` : key

describe('unsubscribe token', () => {
  it('round-trips the signup id', () => {
    expect(verifyUnsubscribeToken(unsubscribeToken(42, SECRET), SECRET)).toBe(42)
  })

  it.each([
    ['another id with the same signature', () => unsubscribeToken(42, SECRET).replace(/^42/, '43')],
    ['another secret', () => unsubscribeToken(42, 'another-secret-another-secret')],
    ['a truncated signature', () => unsubscribeToken(42, SECRET).slice(0, -1)],
    ['garbage', () => 'abc.def'],
    ['empty', () => ''],
  ])('rejects %s', (_name, make) => {
    expect(verifyUnsubscribeToken(make(), SECRET)).toBeNull()
  })
})

describe('isoWeek', () => {
  it.each([
    ['2026-12-10T12:00:00Z', '2026-W50'],
    ['2026-12-14T00:30:00Z', '2026-W51'],
    ['2027-01-01T00:00:00Z', '2026-W53'],
    ['2025-12-29T00:00:00Z', '2026-W01'],
  ])('%s is %s', (date, week) => {
    expect(isoWeek(new Date(date))).toBe(week)
  })
})

describe('digest email', () => {
  const email = () =>
    digestEmail({
      t,
      siteName: 'Easy Deep Learning',
      entries: [
        {
          title: 'Retrieval <practice>',
          tldr: 'It works.',
          level: 'A',
          url: 'https://x.test/research/a',
        },
      ],
      picks: [{ title: 'New "study"', url: 'https://news.test/a?b=1&c=2', source: 'MIT' }],
      unsubscribeUrl: 'https://x.test/unsubscribe?token=1.abc',
    })

  it('lists entries with levels, picks without, and the unsubscribe link', () => {
    const { subject, text, html } = email()
    expect(subject).toBe('subject:{"site":"Easy Deep Learning","count":2}')
    expect(text).toContain('[level:{"level":"A"}] Retrieval <practice>')
    expect(text).toContain('New "study" (MIT)')
    expect(text).toContain('unsubscribe: https://x.test/unsubscribe?token=1.abc')
    expect(html).toContain('href="https://x.test/unsubscribe?token=1.abc"')
  })

  it('escapes text and URLs from feeds in the HTML', () => {
    const { html } = email()
    expect(html).toContain('Retrieval &#60;practice&#62;')
    expect(html).toContain('New &#34;study&#34;')
    expect(html).toContain('href="https://news.test/a?b=1&#38;c=2"')
    expect(html).not.toContain('<practice>')
  })
})

describe('/api/cron/digest', () => {
  it('refuses calls without the cron secret on Vercel', async () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('CRON_SECRET', undefined)
    vi.stubEnv('DATABASE_URL', 'postgresql://unused@127.0.0.1:5432/unused')
    vi.stubEnv('PAYLOAD_SECRET', SECRET)
    try {
      const { GET } = await import('@/app/api/cron/digest/route')
      const response = await GET(new Request('http://localhost/api/cron/digest'))
      expect(response.status).toBe(401)
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
