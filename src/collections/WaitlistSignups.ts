import type { CollectionConfig } from 'payload'

import { authenticated } from '@/access'
import { locales } from '@/i18n/locales'

export const WaitlistSignups: CollectionConfig = {
  slug: 'waitlist-signups',
  labels: { singular: 'Waitlist signup', plural: 'Waitlist' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'locale', 'source', 'unsubscribedAt', 'createdAt'],
  },
  // Signups are created server-side via the Local API; the public REST/GraphQL API stays closed.
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'source',
      type: 'text',
      admin: { description: 'Where the signup came from, e.g. "landing-hero".' },
    },
    {
      name: 'locale',
      type: 'select',
      options: [...locales],
      defaultValue: 'en',
      admin: { description: 'Site language at signup; the digest is sent in it.' },
    },
    {
      name: 'unsubscribedAt',
      type: 'date',
      admin: { description: 'Set by the unsubscribe link. Never mailed again while set.' },
    },
  ],
}
