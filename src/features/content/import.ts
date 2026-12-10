import type { Payload, RequiredDataFromCollectionSlug } from 'payload'

import type { Entry } from '@/payload-types'

import type { ContentFile, ContentError } from './schema'

// Framework-free: used by scripts/import-content.ts and the int tests.

/** Markdown → the `body` rich text. Injected so tests and the script share one converter. */
export type ToRichText = (markdown: string) => Entry['body'] | Promise<Entry['body']>

export type ContentImportResult = {
  created: string[]
  updated: string[]
  errors: ContentError[]
}

type Groups = Pick<Entry, 'research' | 'myth' | 'tool' | 'course' | 'news'>

const dateTime = (date?: string) => (date ? `${date}T00:00:00.000Z` : undefined)

async function toData(file: ContentFile, toRichText: ToRichText) {
  const { front } = file
  const localized = {
    title: front.title,
    tldr: front.tldr,
    forBeginners: front.forBeginners,
    body: file.markdown ? await toRichText(file.markdown) : undefined,
  }
  if (file.locale !== 'en') {
    // Translation file: only localized text, plus localized notes and group text.
    return {
      ...localized,
      ...(front.readingList?.note ? { readingList: { note: front.readingList.note } } : {}),
      ...(pickGroups(front) as Groups),
    }
  }
  return {
    ...localized,
    slug: file.slug,
    rubric: file.rubric,
    evidenceLevel: front.evidenceLevel,
    populations: front.populations,
    publishedAt:
      dateTime(front.publishedAt) ?? (front.publish ? new Date().toISOString() : undefined),
    reviewedAt: dateTime(front.reviewedAt),
    tags: front.tags,
    practiceUrl: front.practiceUrl,
    readingList: front.readingList,
    sources: front.sources,
    ...(pickGroups(front) as Groups),
  }
}

function pickGroups(front: ContentFile['front']) {
  const groups: Record<string, unknown> = {}
  for (const name of ['research', 'myth', 'tool', 'course', 'news'] as const) {
    if (front[name]) groups[name] = front[name]
  }
  return groups
}

/**
 * Upserts entries by slug: English files first (they create the entry), then translations.
 * A file without `publish: true` saves a draft, so nothing goes live by accident; a published
 * entry keeps its live version until a file publishes again.
 */
export async function importContent(
  payload: Payload,
  files: ContentFile[],
  toRichText: ToRichText,
): Promise<ContentImportResult> {
  const result: ContentImportResult = { created: [], updated: [], errors: [] }
  const context = { disableRevalidate: true }
  const ordered = [...files].sort((a, b) => Number(a.locale !== 'en') - Number(b.locale !== 'en'))

  for (const file of ordered) {
    try {
      const { docs } = await payload.find({
        collection: 'entries',
        where: { slug: { equals: file.slug } },
        limit: 1,
        depth: 0,
        draft: true,
      })
      const existing = docs[0]
      // A translation never publishes an entry whose English version is not live yet.
      const draft =
        !file.front.publish || (file.locale !== 'en' && existing?._status !== 'published')
      const data = { ...(await toData(file, toRichText)), _status: draft ? 'draft' : 'published' }

      if (!existing) {
        if (file.locale !== 'en') {
          result.errors.push({ path: file.path, fields: ['translation without an English file'] })
          continue
        }
        await payload.create({
          collection: 'entries',
          locale: 'en',
          draft,
          context,
          data: data as RequiredDataFromCollectionSlug<'entries'>,
        })
        result.created.push(file.path)
      } else {
        await payload.update({
          collection: 'entries',
          id: existing.id,
          locale: file.locale,
          draft,
          context,
          data: data as Partial<Entry>,
        })
        result.updated.push(file.path)
      }
    } catch (error) {
      result.errors.push({ path: file.path, fields: [describe(error)] })
    }
  }
  return result
}

function describe(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { errors?: Array<{ path?: string }> } }).data
    const paths = data?.errors?.map((e) => e.path).filter(Boolean)
    if (paths?.length) return paths.join(', ')
  }
  return error instanceof Error ? error.message : String(error)
}
