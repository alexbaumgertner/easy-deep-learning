import { describe, expect, it } from 'vitest'

import { isContentError, parseContentFile, splitFrontMatter } from '@/features/content/schema'

const file = (front: string, body = 'Body text.') => `---\n${front}\n---\n\n${body}\n`

const valid = `title: Retrieval practice
tldr: Testing yourself beats rereading.
evidenceLevel: A
publish: true
sources:
  - citation: Dunlosky et al. (2013)
    url: https://doi.org/10.1177/1529100612453266
    level: A`

describe('splitFrontMatter', () => {
  it('splits YAML from the Markdown body and ignores a BOM', () => {
    expect(splitFrontMatter('﻿---\na: 1\n---\n# Hi\n')).toEqual({ yaml: 'a: 1', body: '# Hi' })
    expect(splitFrontMatter('# No front matter')).toBeNull()
  })
})

describe('parseContentFile', () => {
  it('takes locale, rubric and slug from the path', () => {
    const parsed = parseContentFile('en/research/retrieval-practice.md', file(valid))
    expect(parsed).toMatchObject({
      locale: 'en',
      rubric: 'research',
      slug: 'retrieval-practice',
      markdown: 'Body text.',
      front: { title: 'Retrieval practice', publish: true, evidenceLevel: 'A' },
    })
  })

  it('defaults to a draft', () => {
    const parsed = parseContentFile('en/myths/x.md', file('title: X\ntldr: Short.'))
    expect(isContentError(parsed) ? null : parsed.front.publish).toBe(false)
  })

  it.each([
    ['unknown rubric in the path', 'en/blog/x.md', file(valid), ['rubric']],
    [
      'rubric that contradicts the path',
      'en/myths/x.md',
      file(`${valid}\nrubric: tools`),
      ['rubric'],
    ],
    [
      'level outside A–D',
      'en/research/x.md',
      file(valid.replace('evidenceLevel: A', 'evidenceLevel: E')),
      ['evidenceLevel'],
    ],
    [
      'publish without sources',
      'en/research/x.md',
      file('title: X\ntldr: T\nevidenceLevel: B\npublish: true'),
      ['sources'],
    ],
    [
      'bad slug',
      'en/research/Bad_Slug.md',
      file(valid),
      ['path (expected <locale>/<rubric>/<slug>.md)'],
    ],
    [
      'unknown locale',
      'de/research/x.md',
      file(valid),
      ['path (expected <locale>/<rubric>/<slug>.md)'],
    ],
    ['unknown field', 'en/research/x.md', file(`${valid}\nauthor: me`), ['front matter']],
    ['invalid YAML', 'en/research/x.md', file('title: [unclosed'), ['front matter (invalid YAML)']],
    [
      'bad source URL',
      'en/research/x.md',
      file(valid.replace('https://doi.org', 'javascript://doi.org')),
      ['sources.0.url'],
    ],
  ])('reports %s', (_name, path, text, fields) => {
    expect(parseContentFile(path, text)).toEqual({ path, fields })
  })

  it('lets a translation publish without repeating sources', () => {
    const parsed = parseContentFile(
      'ru/research/x.md',
      file('title: Икс\ntldr: Коротко.\npublish: true'),
    )
    expect(isContentError(parsed)).toBe(false)
  })
})
