import type { Payload } from 'payload'

import { RetryLater, triageResultSchema, type Classify } from './schema'

// Framework-free: the cron route and the int tests call it with their own classifier.

/** `stopped`: why the run ended early (a temporary API error); the rest waits for the next run. */
export type TriageReport = { triaged: number; failed: number; stopped?: string }

/**
 * Triages up to `limit` candidates with status `new`, oldest first. Invalid model output keeps the
 * candidate `new` with `triageError`; one failure never stops the run, a temporary one (RetryLater) does.
 */
export async function triageCandidates(
  payload: Payload,
  { classify, limit, now = new Date() }: { classify: Classify; limit: number; now?: Date },
): Promise<TriageReport> {
  const report: TriageReport = { triaged: 0, failed: 0 }
  if (limit <= 0) return report
  const { docs } = await payload.find({
    collection: 'candidates',
    where: { status: { equals: 'new' }, triageError: { exists: false } },
    sort: 'createdAt',
    limit,
    depth: 1,
  })

  for (const candidate of docs) {
    const sourceName = typeof candidate.source === 'object' ? candidate.source?.name : undefined
    let error: string
    try {
      const raw = await classify({
        title: candidate.title,
        url: candidate.url,
        summary: candidate.summary,
        sourceName,
      })
      const parsed = triageResultSchema.safeParse(raw)
      if (parsed.success) {
        await payload.update({
          collection: 'candidates',
          id: candidate.id,
          data: {
            status: 'triaged',
            relevance: parsed.data.relevance,
            suggestedRubric: parsed.data.rubric,
            suggestedLevel: parsed.data.level,
            aiSummary: parsed.data.summary,
            triagedAt: now.toISOString(),
            triageError: null,
          },
        })
        report.triaged++
        continue
      }
      error = `invalid output: ${parsed.error.issues.map((i) => i.path.join('.') || 'root').join(', ')}`
    } catch (cause) {
      if (cause instanceof RetryLater) {
        report.stopped = cause.message
        break
      }
      error = (cause instanceof Error ? cause.message : String(cause)).slice(0, 200)
    }
    await payload.update({
      collection: 'candidates',
      id: candidate.id,
      data: { triageError: error },
    })
    report.failed++
  }
  return report
}
