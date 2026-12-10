import { revalidatePath } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
  Condition,
  Field,
  PayloadRequest,
} from 'payload'

import { authenticated, publishedStatusOrAuthenticated } from '@/access'
import {
  EVIDENCE_LEVELS,
  POPULATIONS,
  RUBRICS,
  SLUG_PATTERN,
  entryPaths,
  type Rubric,
} from '@/features/entries/constants'
import { locales } from '@/i18n/locales'

const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ')
const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: label(value) }))

/** Admin condition: show a rubric's own fields only while that rubric is selected. */
export const showForRubric =
  (rubric: Rubric): Condition =>
  (data) =>
    data?.rubric === rubric

/** Rubric-specific fields (docs/product.md → Content model), one group per rubric. */
export const rubricGroups = [
  {
    name: 'research',
    type: 'group',
    admin: { condition: showForRubric('research') },
    fields: [
      {
        name: 'design',
        type: 'select',
        options: options([
          'meta_analysis',
          'systematic_review',
          'rct',
          'quasi_experiment',
          'correlational',
          'cross_sectional',
          'qualitative',
          'lab_experiment',
          'theory',
        ]),
      },
      { name: 'sample', type: 'text', localized: true, admin: { description: 'N, age, country' } },
      { name: 'effectSize', type: 'text', admin: { description: 'e.g. g = 0.45, r = .14' } },
      { name: 'limitations', type: 'textarea', localized: true },
      { name: 'notProven', label: 'What it does NOT prove', type: 'textarea', localized: true },
    ],
  },
  {
    name: 'myth',
    type: 'group',
    admin: { condition: showForRubric('myths') },
    fields: [
      { name: 'statement', type: 'text', localized: true },
      { name: 'verdict', type: 'select', options: options(['myth', 'partly', 'supported']) },
      { name: 'origin', label: 'Where it came from', type: 'textarea', localized: true },
    ],
  },
  {
    name: 'tool',
    type: 'group',
    admin: { condition: showForRubric('tools') },
    fields: [
      { name: 'mechanism', type: 'text', localized: true },
      { name: 'independentEvidence', type: 'textarea', localized: true },
      { name: 'price', type: 'text', localized: true },
      { name: 'platforms', type: 'text', hasMany: true },
    ],
  },
  {
    name: 'course',
    type: 'group',
    admin: { condition: showForRubric('courses') },
    fields: [
      { name: 'audience', type: 'text', localized: true },
      {
        name: 'designChecklist',
        type: 'select',
        hasMany: true,
        options: options([
          'retrieval',
          'spacing',
          'worked_examples',
          'feedback',
          'cognitive_load',
          'assessment_alignment',
        ]),
      },
      { name: 'price', type: 'text', localized: true },
      { name: 'language', type: 'text' },
    ],
  },
  {
    name: 'news',
    type: 'group',
    admin: { condition: showForRubric('news') },
    fields: [
      {
        name: 'eventType',
        type: 'select',
        options: options(['publication', 'report', 'policy', 'platform', 'university']),
      },
      { name: 'whyItMatters', type: 'text', localized: true },
    ],
  },
] satisfies Field[]

type EntryRef = { rubric?: string | null; slug?: string | null; _status?: string | null }

/** Paths to revalidate after a change: home + the entry's page now and, if it moved, before. */
export function pathsToRevalidate(doc: EntryRef, previous?: EntryRef): string[] {
  const paths = new Set(locales.map((locale) => `/${locale}`))
  for (const ref of [doc, previous]) {
    if (ref?.rubric && ref.slug) {
      for (const path of entryPaths(locales, ref.rubric, ref.slug)) paths.add(path)
    }
  }
  return [...paths]
}

// Scripts and tests run outside a Next.js request, where revalidatePath throws.
function revalidate(req: PayloadRequest, doc: EntryRef, previous?: EntryRef) {
  if (req.context.disableRevalidate) return
  for (const path of pathsToRevalidate(doc, previous)) revalidatePath(path)
}

export const afterChange: CollectionAfterChangeHook = ({ doc, previousDoc, req }) => {
  // Saving a draft of a never-published entry changes no public page.
  if (doc._status === 'published' || previousDoc?._status === 'published') {
    revalidate(req, doc, previousDoc)
  }
  return doc
}

export const afterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
  revalidate(req, doc)
  return doc
}

export const Entries: CollectionConfig = {
  slug: 'entries',
  labels: { singular: 'Entry', plural: 'Entries' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'rubric', 'evidenceLevel', '_status', 'publishedAt'],
    listSearchableFields: ['title', 'slug'],
  },
  defaultSort: '-publishedAt',
  // Drafts skip validation, so `required` below binds on publish only (story 004, criterion 7).
  versions: { drafts: true },
  access: {
    read: publishedStatusOrAuthenticated,
    readVersions: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  hooks: {
    afterChange: [afterChange],
    afterDelete: [afterDelete],
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Lowercase, digits, dashes. Same in every language.',
      },
      validate: (value: string | null | undefined) =>
        !value || SLUG_PATTERN.test(value) || 'Use lowercase letters, digits and single dashes.',
    },
    {
      name: 'rubric',
      type: 'select',
      required: true,
      index: true,
      options: options(RUBRICS),
      admin: { position: 'sidebar' },
    },
    {
      name: 'evidenceLevel',
      type: 'select',
      required: true,
      options: [
        { value: 'A', label: 'A — several meta-analyses or systematic reviews agree' },
        { value: 'B', label: 'B — individual RCTs or quasi-experiments in real settings' },
        { value: 'C', label: 'C — lab studies, small samples, correlations, preprints' },
        { value: 'D', label: 'D — expert opinion, untested theory' },
      ] satisfies { value: (typeof EVIDENCE_LEVELS)[number]; label: string }[],
      admin: { position: 'sidebar', description: 'Overall level. The editor sets it.' },
    },
    {
      name: 'populations',
      label: 'Evidence comes from',
      type: 'select',
      hasMany: true,
      options: options(POPULATIONS),
      admin: { position: 'sidebar', description: 'Transfer flag: who was studied.' },
    },
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar' } },
    {
      name: 'reviewedAt',
      label: 'Sources checked on',
      type: 'date',
      admin: { position: 'sidebar' },
    },
    {
      name: 'readingList',
      type: 'group',
      admin: { position: 'sidebar' },
      fields: [
        { name: 'featured', label: 'Show in reading list', type: 'checkbox', index: true },
        { name: 'order', type: 'number' },
        { name: 'note', label: 'Why read (one line)', type: 'text', localized: true },
      ],
    },
    {
      name: 'tldr',
      label: 'TL;DR',
      type: 'textarea',
      required: true,
      localized: true,
      maxLength: 400,
      admin: { description: '1–2 sentences.' },
    },
    {
      name: 'forBeginners',
      label: 'What this means for a beginner',
      type: 'textarea',
      localized: true,
    },
    { name: 'body', type: 'richText', localized: true },
    ...rubricGroups,
    {
      name: 'sources',
      type: 'array',
      required: true,
      minRows: 1,
      admin: { description: 'Every claim has a source and a level.' },
      fields: [
        { name: 'citation', type: 'text', required: true },
        { name: 'url', label: 'URL or DOI link', type: 'text', required: true },
        { name: 'type', type: 'text', admin: { description: 'Meta-analysis, RCT, review…' } },
        { name: 'sample', type: 'text' },
        { name: 'level', type: 'select', required: true, options: options(EVIDENCE_LEVELS) },
      ],
    },
    { name: 'tags', type: 'text', hasMany: true },
    { name: 'practiceUrl', label: 'Practice link (GrowToMiddle)', type: 'text' },
  ],
}
