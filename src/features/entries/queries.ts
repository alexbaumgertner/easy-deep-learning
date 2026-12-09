import 'server-only'

import type { Where } from 'payload'

import { defaultLocale, type locales } from '@/i18n/locales'
import { getPayloadClient } from '@/lib/payload'

import { isRubric, SLUG_PATTERN } from './constants'

type Locale = (typeof locales)[number]

/** Published reading-list entries in the editor's order; untranslated fields fall back to English. */
export async function getReadingList(locale: Locale = defaultLocale) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'entries',
    where: { 'readingList.featured': { equals: true } },
    sort: ['readingList.order', '-publishedAt'],
    limit: 50,
    locale,
    fallbackLocale: defaultLocale,
    depth: 0,
    overrideAccess: false,
  })
  return docs
}

/**
 * One published entry by rubric and slug, or null. `translated` is false when the entry has no
 * text in `locale` (the page then shows English and says so).
 */
export async function getEntry({
  rubric,
  slug,
  locale = defaultLocale,
}: {
  rubric: string
  slug: string
  locale?: Locale
}) {
  if (!isRubric(rubric) || !SLUG_PATTERN.test(slug)) return null
  const payload = await getPayloadClient()
  const where: Where = { and: [{ slug: { equals: slug } }, { rubric: { equals: rubric } }] }
  const { docs } = await payload.find({
    collection: 'entries',
    where,
    limit: 1,
    locale,
    fallbackLocale: defaultLocale,
    depth: 0,
    overrideAccess: false,
  })
  const entry = docs[0]
  if (!entry) return null
  if (locale === defaultLocale) return { entry, translated: true }
  const own = await payload.find({
    collection: 'entries',
    where,
    limit: 1,
    locale,
    fallbackLocale: false,
    depth: 0,
    select: { title: true },
    overrideAccess: false,
  })
  return { entry, translated: Boolean(own.docs[0]?.title) }
}

/** Every published entry's public path and last change, for the sitemap. */
export async function getEntryPaths() {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'entries',
    limit: 1000,
    pagination: false,
    depth: 0,
    select: { rubric: true, slug: true, updatedAt: true },
    overrideAccess: false,
  })
  return docs.map((doc) => ({ path: `/${doc.rubric}/${doc.slug}`, lastModified: doc.updatedAt }))
}
