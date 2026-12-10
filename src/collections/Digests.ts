import type { CollectionConfig } from 'payload'

import { authenticated } from '@/access'

/** One record per ISO week the digest went out (story 013): the unique week stops a second send. */
export const Digests: CollectionConfig = {
  slug: 'digests',
  admin: {
    useAsTitle: 'week',
    defaultColumns: ['week', 'status', 'recipients', 'failed', 'entries', 'picks', 'createdAt'],
    description: 'Weekly digest runs. Written by the cron, read-only in practice.',
  },
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    { name: 'week', type: 'text', required: true, unique: true, index: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'sending',
      options: ['sending', 'sent'],
    },
    { name: 'recipients', type: 'number', defaultValue: 0 },
    { name: 'failed', type: 'number', defaultValue: 0 },
    { name: 'entries', type: 'number', defaultValue: 0 },
    { name: 'picks', type: 'number', defaultValue: 0 },
  ],
}
