import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { importContent, type ToRichText } from '@/features/content/import'
import { markdownConverter } from '@/features/content/markdown'
import { isContentError, parseContentFile, type ContentFile } from '@/features/content/schema'

let payload: Payload
let toRichText: ToRichText

const SLUG = 'import-retrieval'
const en = (extra = '', title = 'Retrieval practice') => `---
title: ${title}
tldr: Testing yourself beats rereading.
evidenceLevel: A
sources:
  - citation: Dunlosky et al. (2013)
    url: https://doi.org/10.1177/1529100612453266
    level: A
tags: [memory, retrieval]
research:
  design: meta_analysis
${extra}
---

## Why it works

Recall **strengthens** memory. See [the review](https://doi.org/10.1177/1529100612453266).
`
const ru = `---
title: Практика извлечения
tldr: Проверять себя полезнее, чем перечитывать.
publish: true
---

Вспоминание укрепляет память.
`

function parse(path: string, text: string): ContentFile {
  const parsed = parseContentFile(path, text)
  if (isContentError(parsed)) throw new Error(parsed.fields.join(', '))
  return parsed
}

const clear = () =>
  payload.delete({
    collection: 'entries',
    where: { slug: { like: 'import-' } },
    context: { disableRevalidate: true },
  })

const anonymous = (locale: 'en' | 'ru' = 'en') =>
  payload.find({
    collection: 'entries',
    where: { slug: { equals: SLUG } },
    overrideAccess: false,
    locale,
  })

describe('content import', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
    toRichText = await markdownConverter(payload)
  })
  beforeEach(clear)
  afterAll(async () => {
    await clear()
    await payload.destroy()
  })

  it('creates a draft with rich text by default, invisible to the public', async () => {
    const result = await importContent(payload, [parse(`en/research/${SLUG}.md`, en())], toRichText)
    expect(result).toMatchObject({ created: [`en/research/${SLUG}.md`], errors: [] })

    expect((await anonymous()).totalDocs).toBe(0)
    const { docs } = await payload.find({
      collection: 'entries',
      where: { slug: { equals: SLUG } },
      draft: true,
    })
    expect(docs[0]).toMatchObject({
      tags: ['memory', 'retrieval'],
      _status: 'draft',
      rubric: 'research',
      research: { design: 'meta_analysis' },
    })
    const types = docs[0]?.body?.root.children.map((node) => node.type)
    expect(types).toEqual(['heading', 'paragraph'])
  })

  it('publishes with publish: true, adds the translation and updates without duplicates', async () => {
    const files = [
      parse(`ru/research/${SLUG}.md`, ru),
      parse(`en/research/${SLUG}.md`, en('publish: true')),
    ]
    const first = await importContent(payload, files, toRichText)
    expect(first.errors).toEqual([])
    expect(first.created).toHaveLength(1)
    expect(first.updated).toEqual([`ru/research/${SLUG}.md`])

    expect((await anonymous('ru')).docs[0]?.title).toBe('Практика извлечения')

    const again = await importContent(
      payload,
      [parse(`en/research/${SLUG}.md`, en('publish: true', 'Retrieval practice, revised'))],
      toRichText,
    )
    expect(again.updated).toHaveLength(1)
    const { docs, totalDocs } = await anonymous()
    expect(totalDocs).toBe(1)
    expect(docs[0]?.title).toBe('Retrieval practice, revised')
  })

  it('keeps the live version when a later file is a draft', async () => {
    await importContent(payload, [parse(`en/research/${SLUG}.md`, en('publish: true'))], toRichText)
    await importContent(
      payload,
      [parse(`en/research/${SLUG}.md`, en('', 'Unreviewed rewrite'))],
      toRichText,
    )
    expect((await anonymous()).docs[0]?.title).toBe('Retrieval practice')
  })

  it('reports a file Payload rejects and imports the rest', async () => {
    const bad = parse(
      'en/research/import-bad.md',
      en('publish: true').replace('meta_analysis', 'vibes'),
    )
    const good = parse(`en/research/${SLUG}.md`, en())
    const result = await importContent(payload, [bad, good], toRichText)
    expect(result.created).toEqual([`en/research/${SLUG}.md`])
    expect(result.errors).toEqual([
      { path: 'en/research/import-bad.md', fields: [expect.stringMatching(/design/)] },
    ])
  })

  it('does not let a translation publish an English draft', async () => {
    const files = [parse(`en/research/${SLUG}.md`, en()), parse(`ru/research/${SLUG}.md`, ru)]
    await importContent(payload, files, toRichText)
    expect((await anonymous()).totalDocs).toBe(0)
  })

  it('refuses a translation without an English entry', async () => {
    const result = await importContent(
      payload,
      [parse('ru/research/import-orphan.md', ru)],
      toRichText,
    )
    expect(result.errors).toEqual([
      { path: 'ru/research/import-orphan.md', fields: ['translation without an English file'] },
    ])
  })
})
