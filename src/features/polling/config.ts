import type { Source } from '@/payload-types'

import { feedAdapter } from './adapters/feed'
import { crossrefAdapter, ericAdapter, openAlexAdapter } from './adapters/scholarly'
import type { SourceAdapter } from './types'

/**
 * Journals watched through OpenAlex and Crossref (brief → source polling). Double-check ISSNs before adding.
 * Learning and Instruction; Educational Psychology Review; Teaching and Teacher Education; AERJ;
 * Sociology of Education; Economics of Education Review.
 */
export const JOURNAL_ISSNS = [
  '0959-4752',
  '1040-726X',
  '0742-051X',
  '0002-8312',
  '0038-0407',
  '0272-7757',
] as const

/** ERIC queries: the site's core topics. */
export const ERIC_QUERIES = [
  'deep approach to learning',
  'retrieval practice',
  'spaced practice',
  'cognitive load',
  'adult learners online course',
] as const

/** Words that make an item from a general news feed relevant (sources with needsTopicFilter). */
export const TOPIC_KEYWORDS = [
  'learn',
  'learning',
  'teach',
  'teaching',
  'student',
  'education',
  'school',
  'course',
  'curriculum',
  'memory',
  'cognitive',
  'classroom',
  'study',
  'studying',
  'exam',
  'tutor',
  'literacy',
  'pedagog',
  'mooc',
  'skill',
  'обучен',
  'учеб',
  'образован',
  'студент',
  'школ',
] as const

/** Adapters for API sources, keyed by the source's `key` in the registry. */
const API_ADAPTERS: Record<string, SourceAdapter> = {
  openalex: openAlexAdapter(JOURNAL_ISSNS),
  'crossref-issn': crossrefAdapter(JOURNAL_ISSNS),
  eric: ericAdapter(ERIC_QUERIES),
}

/**
 * Which adapter polls a source. Extension point: add a method or an API key here.
 * `scrape` and `manual` have no adapter yet and are reported as skipped.
 */
export function adapterFor(source: Pick<Source, 'method' | 'key'>): SourceAdapter | undefined {
  switch (source.method) {
    case 'rss':
    case 'atom':
      return feedAdapter
    case 'api':
      return API_ADAPTERS[source.key]
    default:
      return undefined
  }
}
