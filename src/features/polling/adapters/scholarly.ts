import { z } from 'zod'

import { isoDate, normalizeDoi, plainText } from '../text'
import type { PolledItem, SourceAdapter } from '../types'

// Scholarly APIs (story 011). Which journals and queries to watch lives in ../config.ts.

const day = (date: Date) => date.toISOString().slice(0, 10)

async function json(fetch: (url: string) => Promise<Response>, url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

const openAlexSchema = z.object({
  results: z.array(
    z.object({
      id: z.string(),
      doi: z.string().nullish(),
      title: z.string().nullish(),
      publication_date: z.string().nullish(),
      primary_location: z.object({ landing_page_url: z.string().nullish() }).nullish(),
    }),
  ),
})

/** OpenAlex works from the configured journals (by ISSN), newest first. */
export const openAlexAdapter =
  (issns: readonly string[]): SourceAdapter =>
  async (_source, { fetch, since }) => {
    const filter = `primary_location.source.issn:${issns.join('|')},from_publication_date:${day(since)},type:article`
    const url = `https://api.openalex.org/works?filter=${encodeURIComponent(filter)}&sort=publication_date:desc&per-page=50`
    const { results } = openAlexSchema.parse(await json(fetch, url))
    return results.flatMap((work): PolledItem[] => {
      const doi = normalizeDoi(work.doi)
      const link = doi
        ? `https://doi.org/${doi}`
        : (work.primary_location?.landing_page_url ?? work.id)
      const title = plainText(work.title ?? '', 300)
      return title
        ? [{ title, url: link, doi, publishedAt: isoDate(work.publication_date ?? undefined) }]
        : []
    })
  }

const crossrefSchema = z.object({
  message: z.object({
    items: z.array(
      z.object({
        DOI: z.string(),
        URL: z.string().nullish(),
        title: z.array(z.string()).nullish(),
        abstract: z.string().nullish(),
        published: z.object({ 'date-parts': z.array(z.array(z.number())) }).nullish(),
      }),
    ),
  }),
})

const datePartsIso = (parts?: number[][]) => {
  const [year, month = 1, dayOfMonth = 1] = parts?.[0] ?? []
  return year ? new Date(Date.UTC(year, month - 1, dayOfMonth)).toISOString() : undefined
}

/** Crossref works per ISSN since the last poll (one request per journal). */
export const crossrefAdapter =
  (issns: readonly string[]): SourceAdapter =>
  async (_source, { fetch, since }) => {
    const items: PolledItem[] = []
    for (const issn of issns) {
      const url = `https://api.crossref.org/works?filter=issn:${issn},from-pub-date:${day(since)}&sort=published&order=desc&rows=50`
      const { message } = crossrefSchema.parse(await json(fetch, url))
      for (const work of message.items) {
        const doi = normalizeDoi(work.DOI)
        const title = plainText(work.title?.[0], 300)
        if (!doi || !title) continue
        items.push({
          title,
          url: `https://doi.org/${doi}`,
          doi,
          summary: plainText(work.abstract ?? undefined) || undefined,
          publishedAt: datePartsIso(work.published?.['date-parts']),
        })
      }
    }
    return items
  }

const ericSchema = z.object({
  response: z.object({
    docs: z.array(
      z.object({
        id: z.string(),
        title: z.string().nullish(),
        description: z.string().nullish(),
        publicationdateyear: z.number().nullish(),
        url: z.string().nullish(),
      }),
    ),
  }),
})

/** ERIC (IES) search for the configured queries; ERIC dates are years only. */
export const ericAdapter =
  (queries: readonly string[]): SourceAdapter =>
  async (_source, { fetch, since }) => {
    const items: PolledItem[] = []
    for (const query of queries) {
      const search = `${query} publicationdateyear:${since.getUTCFullYear()}`
      const url = `https://api.ies.ed.gov/eric/?search=${encodeURIComponent(search)}&format=json&rows=50&fields=id,title,description,publicationdateyear,url`
      const { response } = ericSchema.parse(await json(fetch, url))
      for (const doc of response.docs) {
        const title = plainText(doc.title ?? '', 300)
        if (!title) continue
        items.push({
          title,
          url: `https://eric.ed.gov/?id=${doc.id}`,
          summary: plainText(doc.description ?? undefined) || undefined,
          publishedAt: doc.publicationdateyear
            ? new Date(Date.UTC(doc.publicationdateyear, 0, 1)).toISOString()
            : undefined,
        })
      }
    }
    return items
  }
