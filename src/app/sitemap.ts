import type { MetadataRoute } from 'next'

import { getEntryPaths } from '@/features/entries/queries'
import { buildSitemap } from '@/lib/seo'
import { siteUrl } from '@/lib/site-url'

// Reads published content on every request (crawlers fetch it rarely; nothing to revalidate).
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getEntryPaths()
  // The home page lists the reading list: date it by the newest entry.
  const newest = entries.reduce<string | null>(
    (latest, { lastModified }) =>
      lastModified && (!latest || lastModified > latest) ? lastModified : latest,
    null,
  )
  // Every public page (also listed in tests/helpers/public-pages.ts).
  return buildSitemap(siteUrl(), [
    { path: '/', lastModified: newest },
    { path: '/about' },
    ...entries,
  ])
}
