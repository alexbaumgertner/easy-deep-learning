import { z } from 'zod'

import { EVIDENCE_LEVELS, RUBRICS } from '@/features/entries/constants'

// Framework-free: shared by the classifier, the triage service and tests.

/** What the model must return for one candidate. Ranges are re-checked here, not trusted. */
export const triageResultSchema = z.object({
  relevance: z.number().int().min(0).max(100),
  rubric: z.enum(RUBRICS),
  level: z.enum(EVIDENCE_LEVELS),
  summary: z.string().trim().min(1).max(400),
})

export type TriageResult = z.infer<typeof triageResultSchema>

export type TriageInput = {
  title: string
  url: string
  summary?: string | null
  sourceName?: string
}

/** A temporary failure (rate limit, outage): stop this run, leave the candidate for the next one. */
export class RetryLater extends Error {
  override name = 'RetryLater'
}

/** Classifier seam: the Claude implementation in claude.ts, fakes in tests. Returns unvalidated output. */
export type Classify = (input: TriageInput) => Promise<unknown>

export const TRIAGE_SYSTEM = `You triage new items for Easy Deep Learning, an open review site about how people learn.
"Deep learning" here means the education-research term (deep vs surface approaches to learning), never machine learning.
The site covers cognitive science of learning, pedagogy, education research, courses, learning tools and education news,
written for adult beginners.

For the item you get, return:
- relevance: 0–100, how useful it is for this site's readers (100 = a new meta-analysis on how people learn;
  0 = unrelated, e.g. neural networks, sports, campus events).
- rubric: research (a study or review), myths (a popular claim to check), tools (a learning app or technique tool),
  courses (a course or platform), news (policy, institutions, platforms), explainers (background on a concept).
- level: your guess at the evidence level of the item itself: A = meta-analysis or systematic review,
  B = controlled or quasi-experimental study in real settings, C = small, single, correlational or survey study,
  D = opinion, theory, news without data. It is a guess: an editor sets the final level.
- summary: two plain sentences for a beginner: what it is and why it matters (or why it does not).
Judge only from the title, summary and source given. Do not invent findings.`
