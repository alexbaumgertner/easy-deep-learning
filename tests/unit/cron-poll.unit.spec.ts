// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

const triageCandidates = vi.fn(async () => ({ triaged: 0, failed: 0 }))

vi.mock('@/lib/payload', () => ({ getPayloadClient: async () => ({}) }))
vi.mock('@/features/polling/poll', () => ({
  pollSources: async () => [{ key: 'mit', status: 'ok', found: 1, created: 1 }],
  politeFetch: () => fetch,
}))
vi.mock('@/features/triage/triage', () => ({ triageCandidates }))

async function callRoute(extraEnv: Record<string, string>) {
  vi.resetModules()
  vi.stubEnv('DATABASE_URL', 'postgresql://unused@127.0.0.1:5432/unused')
  vi.stubEnv('PAYLOAD_SECRET', 'unit-test-secret-unit-test-secret')
  vi.stubEnv('CRON_SECRET', 'cron-secret-cron-secret')
  for (const [key, value] of Object.entries(extraEnv)) vi.stubEnv(key, value)
  const { GET } = await import('@/app/api/cron/poll/route')
  const response = await GET(
    new Request('http://localhost/api/cron/poll', {
      headers: { authorization: 'Bearer cron-secret-cron-secret' },
    }),
  )
  return (await response.json()) as { created: number; triage: unknown }
}

afterEach(() => {
  vi.unstubAllEnvs()
  triageCandidates.mockClear()
})

describe('/api/cron/poll triage step', () => {
  it('skips triage without ANTHROPIC_API_KEY', async () => {
    const body = await callRoute({ ANTHROPIC_API_KEY: '' })
    expect(body).toMatchObject({ created: 1, triage: 'skipped' })
    expect(triageCandidates).not.toHaveBeenCalled()
  })

  it('runs triage after the poll when the key is set', async () => {
    const body = await callRoute({ ANTHROPIC_API_KEY: 'sk-test', TRIAGE_LIMIT: '5' })
    expect(body.triage).toEqual({ triaged: 0, failed: 0 })
    expect(triageCandidates).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ limit: 5 }),
    )
  })
})
