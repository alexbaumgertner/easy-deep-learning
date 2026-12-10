import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { getReadingList } from '@/features/entries/queries'
import type { Entry, User } from '@/payload-types'

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath }))

let payload: Payload
let editor: User

const context = { disableRevalidate: true }

const source = {
  citation: 'Dunlosky et al. (2013)',
  url: 'https://doi.org/10.1177/1529100612453266',
  level: 'A' as const,
}

function complete(overrides: Partial<Entry> = {}) {
  return {
    title: 'Retrieval practice works',
    slug: `entry-${Math.random().toString(36).slice(2, 10)}`,
    rubric: 'research' as const,
    evidenceLevel: 'A' as const,
    tldr: 'Testing yourself beats rereading.',
    sources: [source],
    _status: 'published' as const,
    ...overrides,
  }
}

const clear = () =>
  payload.delete({ collection: 'entries', where: { id: { exists: true } }, context })

describe('entries', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
    await clear()
    await payload.delete({
      collection: 'users',
      where: { email: { equals: 'entries-editor@example.com' } },
    })
    editor = await payload.create({
      collection: 'users',
      data: { email: 'entries-editor@example.com' },
    })
  })

  beforeEach(clear)

  afterAll(async () => {
    await clear()
    await payload.delete({ collection: 'users', id: editor.id })
    await payload.destroy()
  })

  it('saves a localized draft and publishes it', async () => {
    const draft = await payload.create({
      collection: 'entries',
      context,
      draft: true,
      data: {
        title: 'Deep vs surface',
        slug: 'deep-vs-surface',
        rubric: 'research',
        _status: 'draft',
      },
    })
    expect(draft._status).toBe('draft')

    await payload.update({
      collection: 'entries',
      id: draft.id,
      context,
      locale: 'ru',
      draft: true,
      data: { title: 'Глубокое против поверхностного', tldr: 'Коротко.' },
    })

    const published = await payload.update({
      collection: 'entries',
      id: draft.id,
      context,
      data: {
        tldr: 'It depends on the course.',
        evidenceLevel: 'B',
        sources: [source],
        research: { design: 'systematic_review', sample: '43 longitudinal studies' },
        _status: 'published',
      },
    })
    expect(published._status).toBe('published')

    const ru = await payload.findByID({ collection: 'entries', id: draft.id, locale: 'ru' })
    expect(ru.title).toBe('Глубокое против поверхностного')
    expect(ru.slug).toBe('deep-vs-surface')
    expect(ru.evidenceLevel).toBe('B')
    expect(ru.sources?.[0]?.citation).toBe(source.citation)
    const en = await payload.findByID({ collection: 'entries', id: draft.id, locale: 'en' })
    expect(en.title).toBe('Deep vs surface')
  })

  it('shows anonymous readers published entries only, never drafts or versions', async () => {
    await payload.create({ collection: 'entries', context, data: complete({ title: 'Public' }) })
    await payload.create({
      collection: 'entries',
      context,
      draft: true,
      data: { title: 'Secret draft', slug: 'secret-draft', rubric: 'myths', _status: 'draft' },
    })

    const { docs } = await payload.find({ collection: 'entries', overrideAccess: false })
    expect(docs.map((d) => d.title)).toEqual(['Public'])

    const asDraft = await payload.find({
      collection: 'entries',
      overrideAccess: false,
      draft: true,
    })
    expect(asDraft.docs.map((d) => d.title)).toEqual(['Public'])

    await expect(
      payload.findVersions({ collection: 'entries', overrideAccess: false }),
    ).rejects.toThrow()

    const asEditor = await payload.find({
      collection: 'entries',
      overrideAccess: false,
      draft: true,
      user: { ...editor, collection: 'users' },
    })
    expect(asEditor.docs.map((d) => d.title).sort()).toEqual(['Public', 'Secret draft'])
  })

  it('refuses anonymous create, update and delete', async () => {
    const entry = await payload.create({ collection: 'entries', context, data: complete() })
    await expect(
      payload.create({ collection: 'entries', context, overrideAccess: false, data: complete() }),
    ).rejects.toThrow()
    await expect(
      payload.update({
        collection: 'entries',
        id: entry.id,
        context,
        overrideAccess: false,
        data: { title: 'x' },
      }),
    ).rejects.toThrow()
    await expect(
      payload.delete({ collection: 'entries', id: entry.id, context, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('rejects invalid and duplicate slugs', async () => {
    await expect(
      payload.create({ collection: 'entries', context, data: complete({ slug: 'Not A Slug' }) }),
    ).rejects.toThrow(/slug/i)
    await payload.create({ collection: 'entries', context, data: complete({ slug: 'taken' }) })
    await expect(
      payload.create({ collection: 'entries', context, data: complete({ slug: 'taken' }) }),
    ).rejects.toThrow(/slug/i)
  })

  it('refuses to publish without sources or level, but keeps an incomplete draft', async () => {
    await expect(
      payload.create({ collection: 'entries', context, data: complete({ sources: [] }) }),
    ).rejects.toThrow(/sources/i)
    await expect(
      payload.create({
        collection: 'entries',
        context,
        data: complete({ evidenceLevel: undefined }),
      }),
    ).rejects.toThrow(/evidence/i)

    const draft = await payload.create({
      collection: 'entries',
      context,
      draft: true,
      data: { title: 'Half done', slug: 'half-done', rubric: 'tools', _status: 'draft' },
    })
    expect(draft._status).toBe('draft')
  })

  it("returns the reading list in the editor's order, published only", async () => {
    await payload.create({
      collection: 'entries',
      context,
      data: complete({ title: 'Second', readingList: { featured: true, order: 2 } }),
    })
    await payload.create({
      collection: 'entries',
      context,
      data: complete({
        title: 'First',
        readingList: { featured: true, order: 1, note: 'Start here' },
      }),
    })
    await payload.create({
      collection: 'entries',
      context,
      data: complete({ title: 'Not listed' }),
    })
    await payload.create({
      collection: 'entries',
      context,
      draft: true,
      data: {
        title: 'Draft listed',
        slug: 'draft-listed',
        rubric: 'myths',
        readingList: { featured: true, order: 0 },
        _status: 'draft',
      },
    })

    const list = await getReadingList('en')
    expect(list.map((d) => d.title)).toEqual(['First', 'Second'])
    expect(list[0]?.readingList?.note).toBe('Start here')
  })

  it('returns an empty reading list when nothing is featured', async () => {
    await payload.create({ collection: 'entries', context, data: complete() })
    expect(await getReadingList('en')).toEqual([])
  })

  it('falls back to English in the reading list when a Russian note is missing', async () => {
    await payload.create({
      collection: 'entries',
      context,
      data: complete({
        title: 'Only English',
        readingList: { featured: true, order: 1, note: 'Why' },
      }),
    })
    const [entry] = await getReadingList('ru')
    expect(entry?.title).toBe('Only English')
    expect(entry?.readingList?.note).toBe('Why')
  })
})
