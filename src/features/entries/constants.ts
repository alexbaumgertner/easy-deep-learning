// Shared by the collection config, queries and UI; no framework imports (the Payload CLI loads it).

/** Five rubrics from the brief, plus Explainers (evergreen glossary essays, later). */
export const RUBRICS = ['research', 'myths', 'tools', 'courses', 'news', 'explainers'] as const
export type Rubric = (typeof RUBRICS)[number]

/** Evidence scale after the EEF Toolkit padlocks (docs/product.md → Evidence scale). */
export const EVIDENCE_LEVELS = ['A', 'B', 'C', 'D'] as const
export type EvidenceLevel = (typeof EVIDENCE_LEVELS)[number]

/** Transfer flag: who was studied. */
export const POPULATIONS = [
  'university_students',
  'school_students',
  'adults',
  'adult_self_learners',
  'weird_samples',
  'non_weird_samples',
] as const

/** Lowercase letters and digits separated by single dashes. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const isRubric = (value: unknown): value is Rubric =>
  typeof value === 'string' && (RUBRICS as readonly string[]).includes(value)

/** Public paths of an entry, one per locale (internal, always-prefixed: `/` is served from `/en`). */
export function entryPaths(locales: readonly string[], rubric: string, slug: string): string[] {
  return locales.map((locale) => `/${locale}/${rubric}/${slug}`)
}

/** Items grouped by rubric, in RUBRICS order; empty rubrics are left out, item order is kept. */
export function groupByRubric<T extends { rubric: Rubric }>(items: T[]): Array<[Rubric, T[]]> {
  return RUBRICS.flatMap((rubric) => {
    const group = items.filter((item) => item.rubric === rubric)
    return group.length ? [[rubric, group] as [Rubric, T[]]] : []
  })
}
