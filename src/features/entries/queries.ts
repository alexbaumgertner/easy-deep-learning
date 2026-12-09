import 'server-only'

import { defaultLocale, type locales } from '@/i18n/locales'
import { getPayloadClient } from '@/lib/payload'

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
