import { z } from 'zod'

// Framework-free (no server-only, no next/*): scripts/import-sources.ts and tests import it.

export const SOURCE_SECTIONS = ['universities', 'platforms', 'sciences'] as const
export const SOURCE_SUBSECTIONS = [
  'school_of_education',
  'cognitive',
  'economics',
  'policy_sociology',
  'research_index',
  'industry_watch',
] as const
export const SOURCE_METHODS = ['rss', 'atom', 'api', 'scrape', 'manual'] as const
export const SOURCE_STATUSES = [
  'ok',
  'partial',
  'stale',
  'no_feed',
  'listed',
  'unverified',
] as const
export const SOURCE_LANGS = ['en', 'ru'] as const
export const TOPIC_FILTERS = ['yes', 'partial', 'no'] as const

const httpUrl = z.url({ protocol: /^https?$/ })
const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

/** One CSV row of data/sources-registry.csv, mapped to the `sources` collection's fields. */
export const sourceRowSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    section: z.enum(SOURCE_SECTIONS),
    subsection: z.preprocess(blankToUndefined, z.enum(SOURCE_SUBSECTIONS).optional()),
    name: z.string().trim().min(1).max(200),
    rank_qs2027: z.preprocess(blankToUndefined, z.coerce.number().int().positive().optional()),
    lang: z.enum(SOURCE_LANGS),
    method: z.enum(SOURCE_METHODS),
    url: httpUrl,
    status: z.enum(SOURCE_STATUSES),
    newest_item_seen: z.preprocess(blankToUndefined, z.iso.date().optional()),
    needs_topic_filter: z.enum(TOPIC_FILTERS),
    fallback: z.preprocess(blankToUndefined, httpUrl.optional()),
    notes: z.preprocess(blankToUndefined, z.string().max(1000).optional()),
  })
  .transform((row) => ({
    key: row.id,
    section: row.section,
    subsection: row.subsection ?? null,
    name: row.name,
    rankQs: row.rank_qs2027 ?? null,
    lang: row.lang,
    method: row.method,
    url: row.url,
    status: row.status,
    newestItemSeen: row.newest_item_seen ? `${row.newest_item_seen}T00:00:00.000Z` : null,
    needsTopicFilter: row.needs_topic_filter,
    fallbackUrl: row.fallback ?? null,
    notes: row.notes ?? null,
  }))

export type SourceData = z.output<typeof sourceRowSchema>
export type RowError = { line: number; id: string; fields: string[] }

/** Minimal RFC 4180 parser: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (char === '"') quoted = false
      else field += char
    } else if (char === '"') quoted = true
    else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += char
  }
  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''))
}

/** Valid rows become collection data; invalid rows are reported (line, id, failing columns) and skipped. */
export function parseSourcesCsv(text: string): { sources: SourceData[]; errors: RowError[] } {
  const [header, ...rows] = parseCsv(text.replace(/^﻿/, ''))
  if (!header) return { sources: [], errors: [] }
  const sources: SourceData[] = []
  const errors: RowError[] = []
  rows.forEach((cells, index) => {
    const record = Object.fromEntries(header.map((column, i) => [column.trim(), cells[i] ?? '']))
    const parsed = sourceRowSchema.safeParse(record)
    if (parsed.success) sources.push(parsed.data)
    else {
      const fields = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))]
      errors.push({ line: index + 2, id: record.id ?? '', fields })
    }
  })
  return { sources, errors }
}
