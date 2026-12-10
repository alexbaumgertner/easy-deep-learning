import { EVIDENCE_LEVELS, RUBRICS } from '@/features/entries/constants'

import { RetryLater, TRIAGE_SYSTEM, type Classify } from './schema'

// Plain fetch against the Messages API (story 012: no new library). Framework-free.

const API_URL = 'https://api.anthropic.com/v1/messages'
const API_VERSION = '2026-10-21'

/** Structured-output schema; numeric bounds are re-checked by triageResultSchema. */
const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    relevance: { type: 'integer' },
    rubric: { type: 'string', enum: [...RUBRICS] },
    level: { type: 'string', enum: [...EVIDENCE_LEVELS] },
    summary: { type: 'string' },
  },
  required: ['relevance', 'rubric', 'level', 'summary'],
  additionalProperties: false,
} as const

/** Models with server-side refusal fallbacks (`fallbacks: "default"`); others run without them. */
const SUPPORTS_FALLBACKS = /^claude-(opus-5|fable-5|mythos-5|sonnet-5-5)/

type ApiResponse = { stop_reason?: string; content?: { type: string; text?: string }[] }

/**
 * Claude classifier with structured outputs. Classification is a short task, so effort is low.
 * Server-side fallbacks re-run a declined request on a fallback model inside the same call.
 * 429 / 5xx / network errors throw RetryLater: the run stops and the candidate stays untouched.
 */
export function claudeClassifier({
  apiKey,
  model,
  fetch = globalThis.fetch,
}: {
  apiKey: string
  model: string
  fetch?: typeof globalThis.fetch
}): Classify {
  const fallbacks = SUPPORTS_FALLBACKS.test(model)
  return async (input) => {
    let response: Response
    try {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': API_VERSION,
          ...(fallbacks ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}),
        },
        body: JSON.stringify({
          model,
          max_tokens: 2048,
          ...(fallbacks ? { fallbacks: 'default' } : {}),
          output_config: { effort: 'low', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
          system: TRIAGE_SYSTEM,
          messages: [
            {
              role: 'user',
              content: [
                `Title: ${input.title}`,
                `Source: ${input.sourceName ?? 'unknown'}`,
                `URL: ${input.url}`,
                `Summary: ${input.summary || '(none)'}`,
              ].join('\n'),
            },
          ],
        }),
        signal: AbortSignal.timeout(60_000),
      })
    } catch (cause) {
      throw new RetryLater(cause instanceof Error ? cause.message : 'network error')
    }
    if (response.status === 429 || response.status >= 500) {
      throw new RetryLater(`HTTP ${response.status}`)
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const body = (await response.json()) as ApiResponse
    if (body.stop_reason === 'refusal') throw new Error('refused')
    if (body.stop_reason === 'max_tokens') throw new Error('truncated')
    const text = body.content?.findLast((block) => block.type === 'text')?.text
    if (!text) throw new Error('no text in response')
    return JSON.parse(text) as unknown
  }
}
