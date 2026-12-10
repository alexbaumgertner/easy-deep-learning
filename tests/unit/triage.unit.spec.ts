// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { claudeClassifier } from '@/features/triage/claude'
import { RetryLater, triageResultSchema } from '@/features/triage/schema'

const valid = { relevance: 80, rubric: 'research', level: 'A', summary: 'A meta-analysis.' }

function fakeApi(result: unknown, stopReason = 'end_turn', status = 200) {
  const bodies: Record<string, unknown>[] = []
  const headers: Record<string, string>[] = []
  const fetch = async (_url: RequestInfo | URL, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
    headers.push(init?.headers as Record<string, string>)
    if (status !== 200) return new Response('{}', { status })
    return new Response(
      JSON.stringify({
        id: 'msg_test',
        type: 'message',
        role: 'assistant',
        model: 'claude-opus-5-5',
        content: [
          { type: 'thinking', thinking: '' },
          { type: 'text', text: JSON.stringify(result) },
        ],
        stop_reason: stopReason,
        stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    )
  }
  return { fetch: fetch as typeof globalThis.fetch, bodies, headers }
}

const input = { title: 'Retrieval practice meta-analysis', url: 'https://example.org/a' }

describe('triage result schema', () => {
  it('accepts a valid result', () => {
    expect(triageResultSchema.safeParse(valid).success).toBe(true)
  })

  it.each([
    ['relevance above 100', { ...valid, relevance: 101 }],
    ['fractional relevance', { ...valid, relevance: 50.5 }],
    ['unknown rubric', { ...valid, rubric: 'ml' }],
    ['unknown level', { ...valid, level: 'E' }],
    ['empty summary', { ...valid, summary: '  ' }],
    ['missing field', { relevance: 10, rubric: 'news', level: 'D' }],
  ])('rejects %s', (_name, value) => {
    expect(triageResultSchema.safeParse(value).success).toBe(false)
  })
})

describe('claude classifier', () => {
  it('sends a low-effort structured request with server-side fallbacks', async () => {
    const api = fakeApi(valid)
    const classify = claudeClassifier({
      apiKey: 'test',
      model: 'claude-opus-5-5',
      fetch: api.fetch,
    })
    await expect(classify(input)).resolves.toEqual(valid)
    const body = api.bodies[0]
    expect(body?.model).toBe('claude-opus-5-5')
    expect(body?.fallbacks).toBe('default')
    expect(api.headers[0]).toMatchObject({
      'x-api-key': 'test',
      'anthropic-beta': 'server-side-fallback-2026-07-01',
    })
    expect(body?.output_config).toMatchObject({ effort: 'low', format: { type: 'json_schema' } })
    expect(JSON.stringify(body?.messages)).toContain('Retrieval practice meta-analysis')
  })

  it('leaves fallbacks out for models without them', async () => {
    const api = fakeApi(valid)
    await claudeClassifier({ apiKey: 'test', model: 'claude-haiku-5-5', fetch: api.fetch })(input)
    expect(api.bodies[0]).not.toHaveProperty('fallbacks')
    expect(api.headers[0]).not.toHaveProperty('anthropic-beta')
  })

  it.each([429, 529])('asks to retry later on HTTP %i, fails on other errors', async (status) => {
    const classify = claudeClassifier({
      apiKey: 'test',
      model: 'claude-opus-5-5',
      fetch: fakeApi(valid, 'end_turn', status).fetch,
    })
    await expect(classify(input)).rejects.toBeInstanceOf(RetryLater)
    const bad = claudeClassifier({
      apiKey: 'test',
      model: 'claude-opus-5-5',
      fetch: fakeApi(valid, 'end_turn', 400).fetch,
    })
    await expect(bad(input)).rejects.not.toBeInstanceOf(RetryLater)
  })

  it.each([
    ['refusal', 'refused'],
    ['max_tokens', 'truncated'],
  ])('throws on stop reason %s', async (stopReason, message) => {
    const api = fakeApi(valid, stopReason)
    const classify = claudeClassifier({
      apiKey: 'test',
      model: 'claude-opus-5-5',
      fetch: api.fetch,
    })
    await expect(classify(input)).rejects.toThrow(message)
  })
})
