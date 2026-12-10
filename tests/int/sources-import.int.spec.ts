import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { importSources } from '@/features/sources/import'
import { parseSourcesCsv, type SourceData } from '@/features/sources/schema'

let payload: Payload

const HEADER =
  'id,section,subsection,name,rank_qs2027,lang,method,url,status,newest_item_seen,needs_topic_filter,fallback,notes'
const csv = (name: string) =>
  [
    HEADER,
    `mit,universities,,${name},1,en,rss,https://news.mit.edu/rss/feed,ok,2026-12-06,yes,,`,
    'eric,sciences,research_index,ERIC,,en,api,https://api.ies.ed.gov/eric/,ok,,no,,',
  ].join('\n')
const rows = (name = 'MIT News'): SourceData[] => parseSourcesCsv(csv(name)).sources

const clear = () => payload.delete({ collection: 'sources', where: { id: { exists: true } } })

describe('sources registry', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })
  beforeEach(clear)
  afterAll(async () => {
    await clear()
    await payload.destroy()
  })

  it('imports and re-imports idempotently, keeping admin-only fields', async () => {
    expect(await importSources(payload, rows())).toEqual({ created: 2, updated: 0 })
    const { docs } = await payload.find({ collection: 'sources', sort: 'key' })
    expect(docs.map((d) => [d.key, d.active, d.method])).toEqual([
      ['eric', true, 'api'],
      ['mit', true, 'rss'],
    ])

    const mit = docs.find((d) => d.key === 'mit')
    if (!mit) throw new Error('mit not imported')
    await payload.update({ collection: 'sources', id: mit.id, data: { active: false } })

    expect(await importSources(payload, rows('MIT News Office'))).toEqual({
      created: 0,
      updated: 2,
    })
    const after = await payload.find({ collection: 'sources', where: { key: { equals: 'mit' } } })
    expect(after.totalDocs).toBe(1)
    expect(after.docs[0]).toMatchObject({ name: 'MIT News Office', active: false })
    expect((await payload.count({ collection: 'sources' })).totalDocs).toBe(2)
  })

  it('refuses anonymous reads and writes', async () => {
    await importSources(payload, rows())
    const [first] = (await payload.find({ collection: 'sources', limit: 1 })).docs
    if (!first) throw new Error('nothing imported')

    await expect(payload.find({ collection: 'sources', overrideAccess: false })).rejects.toThrow()
    const [data] = rows()
    if (!data) throw new Error('no row')
    await expect(
      payload.create({
        collection: 'sources',
        overrideAccess: false,
        data: { ...data, key: 'anon' },
      }),
    ).rejects.toThrow()
    await expect(
      payload.update({
        collection: 'sources',
        id: first.id,
        overrideAccess: false,
        data: { active: false },
      }),
    ).rejects.toThrow()
    await expect(
      payload.delete({ collection: 'sources', id: first.id, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('rejects a non-http URL entered in the admin', async () => {
    const [data] = rows()
    if (!data) throw new Error('no row')
    await expect(
      payload.create({ collection: 'sources', data: { ...data, url: 'javascript:alert(1)' } }),
    ).rejects.toThrow(/url/i)
  })
})
