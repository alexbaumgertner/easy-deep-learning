import type { CollectionConfig } from 'payload'

import { authenticated } from '@/access'
import {
  SOURCE_LANGS,
  SOURCE_METHODS,
  SOURCE_SECTIONS,
  SOURCE_STATUSES,
  SOURCE_SUBSECTIONS,
  TOPIC_FILTERS,
} from '@/features/sources/schema'

const options = (values: readonly string[]) => values.map((value) => ({ label: value, value }))

const validateUrl = (value: unknown) => {
  if (value === null || value === undefined || value === '') return true
  try {
    const { protocol } = new URL(String(value))
    return protocol === 'https:' || protocol === 'http:' ? true : 'Use an http(s) URL.'
  } catch {
    return 'Use an http(s) URL.'
  }
}

/**
 * Monitored sources for the future poller (story 008). Admin only: not part of the public site.
 * Filled from data/sources-registry.csv with `pnpm sources:import`; `active` is edited in the admin.
 */
export const Sources: CollectionConfig = {
  slug: 'sources',
  labels: { singular: 'Source', plural: 'Sources' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'section', 'method', 'status', 'active', 'lastPolledAt'],
    listSearchableFields: ['name', 'key', 'url'],
    group: 'Monitoring',
  },
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    {
      name: 'key',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'The `id` column of the registry CSV; the import matches on it.' },
    },
    { name: 'name', type: 'text', required: true },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      index: true,
      admin: { description: 'Polled when on. Not in the CSV, so a re-import keeps it.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'section',
          type: 'select',
          required: true,
          index: true,
          options: options(SOURCE_SECTIONS),
        },
        { name: 'subsection', type: 'select', options: options(SOURCE_SUBSECTIONS) },
        { name: 'lang', type: 'select', required: true, options: options(SOURCE_LANGS) },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'method',
          type: 'select',
          required: true,
          index: true,
          options: options(SOURCE_METHODS),
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          index: true,
          options: options(SOURCE_STATUSES),
        },
        {
          name: 'needsTopicFilter',
          type: 'select',
          required: true,
          options: options(TOPIC_FILTERS),
        },
      ],
    },
    { name: 'url', type: 'text', required: true, validate: validateUrl },
    { name: 'fallbackUrl', type: 'text', validate: validateUrl },
    {
      type: 'row',
      fields: [
        { name: 'rankQs', type: 'number', admin: { description: 'QS 2027 rank (universities).' } },
        { name: 'newestItemSeen', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
      ],
    },
    { name: 'notes', type: 'textarea' },
    {
      type: 'collapsible',
      label: 'Last poll',
      admin: { initCollapsed: true },
      fields: [
        { name: 'lastPolledAt', type: 'date', admin: { readOnly: true } },
        {
          name: 'lastFound',
          type: 'number',
          admin: { readOnly: true, description: 'New candidates' },
        },
        { name: 'lastError', type: 'text', admin: { readOnly: true } },
      ],
    },
  ],
}
