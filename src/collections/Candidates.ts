import type { CollectionConfig } from 'payload'

import { authenticated } from '@/access'
import { EVIDENCE_LEVELS, RUBRICS } from '@/features/entries/constants'

export const CANDIDATE_STATUSES = ['new', 'triaged', 'accepted', 'rejected'] as const

/**
 * The editor's inbox (story 011): new items from monitored sources. Admin only. Filled by the poller
 * (`/api/cron/poll`); deduped by normalized URL and by DOI.
 */
export const Candidates: CollectionConfig = {
  slug: 'candidates',
  labels: { singular: 'Candidate', plural: 'Candidates' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'relevance', 'suggestedRubric', 'status', 'publishedAt'],
    listSearchableFields: ['title', 'url', 'doi'],
    group: 'Monitoring',
  },
  defaultSort: '-createdAt',
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      index: true,
      options: CANDIDATE_STATUSES.map((value) => ({ label: value, value })),
    },
    {
      name: 'url',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Normalized: https, no tracking parameters.' },
    },
    { name: 'doi', type: 'text', index: true },
    { name: 'source', type: 'relationship', relationTo: 'sources', index: true },
    { name: 'publishedAt', type: 'date', index: true },
    { name: 'summary', type: 'textarea' },
    {
      type: 'collapsible',
      label: 'AI triage (a guess: the editor decides)',
      fields: [
        {
          name: 'relevance',
          type: 'number',
          min: 0,
          max: 100,
          index: true,
          admin: { readOnly: true, description: '0–100' },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'suggestedRubric',
              type: 'select',
              options: RUBRICS.map((value) => ({ label: value, value })),
              admin: { readOnly: true },
            },
            {
              name: 'suggestedLevel',
              type: 'select',
              options: EVIDENCE_LEVELS.map((value) => ({ label: value, value })),
              admin: { readOnly: true },
            },
          ],
        },
        { name: 'aiSummary', type: 'textarea', admin: { readOnly: true } },
        { name: 'triagedAt', type: 'date', admin: { readOnly: true } },
        { name: 'triageError', type: 'text', admin: { readOnly: true } },
      ],
    },
  ],
}
