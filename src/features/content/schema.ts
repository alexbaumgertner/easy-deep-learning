import { parse as parseYaml } from 'yaml'
import { z } from 'zod'

import { EVIDENCE_LEVELS, POPULATIONS, RUBRICS, SLUG_PATTERN } from '@/features/entries/constants'
import type { Entry } from '@/payload-types'

// Framework-free (no server-only, no next/*): scripts/import-content.ts and tests import it.

export const CONTENT_LOCALES = ['en', 'ru'] as const
export type ContentLocale = (typeof CONTENT_LOCALES)[number]

const httpUrl = z.url({ protocol: /^https?$/ })

const sourceSchema = z.object({
  citation: z.string().trim().min(1),
  url: httpUrl,
  type: z.string().optional(),
  sample: z.string().optional(),
  level: z.enum(EVIDENCE_LEVELS),
})

/** Rubric groups are checked by Payload itself (select options live in the collection config). */
const group = z.record(z.string(), z.unknown()).optional()

/** Front matter of `content/<locale>/<rubric>/<slug>.md`. Localized text comes from each locale's file. */
export const frontMatterSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    rubric: z.enum(RUBRICS).optional(),
    slug: z.string().regex(SLUG_PATTERN).optional(),
    publish: z.boolean().default(false),
    evidenceLevel: z.enum(EVIDENCE_LEVELS).optional(),
    tldr: z.string().trim().min(1).max(400),
    forBeginners: z.string().optional(),
    populations: z.array(z.enum(POPULATIONS)).optional(),
    publishedAt: z.iso.date().optional(),
    reviewedAt: z.iso.date().optional(),
    tags: z.array(z.string()).optional(),
    practiceUrl: httpUrl.optional(),
    readingList: z
      .object({
        featured: z.boolean().optional(),
        order: z.number().int().optional(),
        note: z.string().optional(),
      })
      .optional(),
    sources: z.array(sourceSchema).optional(),
    research: group,
    myth: group,
    tool: group,
    course: group,
    news: group,
  })
  .strict()

export type FrontMatter = z.output<typeof frontMatterSchema>

export type ContentFile = {
  path: string
  locale: ContentLocale
  rubric: Entry['rubric']
  slug: string
  front: FrontMatter
  markdown: string
}

export type ContentError = { path: string; fields: string[] }

const PATH_PATTERN = /(?:^|\/)(en|ru)\/([a-z]+)\/([a-z0-9-]+)\.md$/

/** `---\nyaml\n---\nbody` → parts; null when the file has no front matter. */
export function splitFrontMatter(text: string): { yaml: string; body: string } | null {
  const match = text.replace(/^﻿/, '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  return match ? { yaml: match[1] ?? '', body: (match[2] ?? '').trim() } : null
}

/** One Markdown file → validated content, or the list of failing fields. */
export function parseContentFile(path: string, text: string): ContentFile | ContentError {
  const where = path.replace(/\\/g, '/').match(PATH_PATTERN)
  if (!where) return { path, fields: ['path (expected <locale>/<rubric>/<slug>.md)'] }
  const [, locale, pathRubric, pathSlug] = where as unknown as [
    string,
    ContentLocale,
    string,
    string,
  ]

  const parts = splitFrontMatter(text)
  if (!parts) return { path, fields: ['front matter'] }
  let raw: unknown
  try {
    raw = parseYaml(parts.yaml)
  } catch {
    return { path, fields: ['front matter (invalid YAML)'] }
  }

  const parsed = frontMatterSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      path,
      fields: [...new Set(parsed.error.issues.map((i) => i.path.join('.') || 'front matter'))],
    }
  }
  const front = parsed.data
  const fields: string[] = []
  const rubric = front.rubric ?? pathRubric
  if (
    !(RUBRICS as readonly string[]).includes(rubric) ||
    (front.rubric && front.rubric !== pathRubric)
  ) {
    fields.push('rubric')
  }
  if (front.slug && front.slug !== pathSlug) fields.push('slug')
  if (!SLUG_PATTERN.test(pathSlug)) fields.push('slug')
  if (front.publish && locale === 'en') {
    if (!front.evidenceLevel) fields.push('evidenceLevel')
    if (!front.sources?.length) fields.push('sources')
  }
  if (fields.length) return { path, fields }

  return {
    path,
    locale,
    rubric: rubric as Entry['rubric'],
    slug: pathSlug,
    front,
    markdown: parts.body,
  }
}

export const isContentError = (value: ContentFile | ContentError): value is ContentError =>
  'fields' in value
