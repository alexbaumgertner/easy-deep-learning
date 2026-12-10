import type { Payload, RequiredDataFromCollectionSlug } from 'payload'

import type { Entry } from '../src/payload-types'

/**
 * Idempotent demo content, shared by `pnpm seed` and the Playwright global setup
 * (tests/helpers/e2e-setup.ts), so e2e specs read these rows instead of each seeding their own.
 * Entries are matched by slug: existing rows (and your edits to them) are left alone.
 * Specs rely on a translated entry, an English-only entry and a draft.
 */

type Paragraph = string

function richText(paragraphs: Paragraph[]) {
  return {
    root: {
      type: 'root',
      format: '' as const,
      indent: 0,
      version: 1,
      direction: 'ltr' as const,
      children: paragraphs.map((text) => ({
        type: 'paragraph',
        format: '' as const,
        indent: 0,
        version: 1,
        direction: 'ltr' as const,
        textFormat: 0,
        children: [
          { type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 },
        ],
      })),
    },
  }
}

type EntryText = Pick<Entry, 'title' | 'tldr'> & Partial<Pick<Entry, 'forBeginners' | 'body'>>
type EntrySeed = {
  slug: string
  rubric: Entry['rubric']
  status: 'published' | 'draft'
  en: EntryText
  ru?: EntryText
  data?: Partial<Omit<Entry, 'id' | 'slug' | 'rubric' | 'createdAt' | 'updatedAt'>>
}

/**
 * Demo entries (story 005): a translated research entry, an English-only myth and a draft. Matched by
 * slug; existing rows are left alone. Real content is entered in /admin, not here.
 */
export const demoEntries: EntrySeed[] = [
  {
    slug: 'demo-deep-vs-surface',
    rubric: 'research',
    status: 'published',
    en: {
      title: 'Deep vs surface: is it the learner, or the course?',
      tldr: 'Whether you learn deeply or just memorise depends less on what kind of learner you are and more on what the course rewards.',
      forBeginners:
        'If a course makes you feel you are only cramming, the course may be the problem, not you.',
      body: richText([
        'In 1976, Marton and Säljö asked university students how they had read an article. Some tried to remember the text; others looked for the point behind it.',
      ]),
    },
    ru: {
      title: 'Глубокое или поверхностное: дело в ученике или в курсе?',
      tldr: 'Учитесь ли вы глубоко или просто заучиваете, зависит не столько от того, какой вы ученик, сколько от того, что поощряет курс.',
      forBeginners:
        'Если курс заставляет вас только зубрить, проблема может быть в курсе, а не в вас.',
    },
    data: {
      evidenceLevel: 'B',
      populations: ['university_students', 'adults'],
      reviewedAt: '2026-12-08T00:00:00.000Z',
      practiceUrl: 'https://growtomiddle.dev',
      readingList: { featured: true, order: 1, note: 'Why the name of this site is not about AI.' },
      research: {
        design: 'systematic_review',
        sample: 'University students, mostly Western',
        effectSize: 'r = .14 (deep) / r = −.18 (surface)',
        notProven:
          'That changing a course causes deeper learning: almost all studies are correlational.',
      },
      sources: [
        {
          citation:
            'Marton & Säljö (1976). On qualitative differences in learning: I. Outcome and process.',
          url: 'https://doi.org/10.1111/j.2044-8279.1976.tb02980.x',
          type: 'Interview study',
          sample: '30 university students, Sweden',
          level: 'C',
        },
        {
          citation:
            'Baeten et al. (2010). Using student-centred learning environments to stimulate deep approaches to learning.',
          url: 'https://doi.org/10.1016/j.edurev.2010.06.001',
          type: 'Systematic review',
          sample: 'University studies',
          level: 'A',
        },
      ],
    },
  },
  {
    slug: 'demo-learning-styles',
    rubric: 'myths',
    status: 'published',
    en: {
      title: 'Learning styles: matching teaching to "visual" or "auditory" learners',
      tldr: 'Teaching to a preferred learning style does not improve learning.',
    },
    data: {
      evidenceLevel: 'A',
      populations: ['university_students', 'school_students'],
      myth: {
        statement: 'People learn better when taught in their preferred style.',
        verdict: 'myth',
      },
      sources: [
        {
          citation: 'Pashler et al. (2008). Learning styles: Concepts and evidence.',
          url: 'https://doi.org/10.1111/j.1539-6053.2009.01038.x',
          type: 'Review',
          level: 'A',
        },
      ],
    },
  },
  {
    slug: 'demo-draft-entry',
    rubric: 'research',
    status: 'draft',
    en: { title: 'Unpublished draft', tldr: 'Not public yet.' },
  },
]

export async function seedDemoEntries(payload: Payload): Promise<void> {
  const context = { disableRevalidate: true }
  for (const { slug, rubric, status, en, ru, data: demo } of demoEntries) {
    const { totalDocs } = await payload.count({
      collection: 'entries',
      where: { slug: { equals: slug } },
    })
    if (totalDocs > 0) continue
    const draft = status === 'draft'
    const data = {
      slug,
      rubric,
      ...en,
      ...demo,
      _status: status,
      publishedAt: new Date().toISOString(),
    }
    // Published demo entries carry every required field; drafts may be incomplete.
    const created = draft
      ? await payload.create({ collection: 'entries', locale: 'en', draft: true, data, context })
      : await payload.create({
          collection: 'entries',
          locale: 'en',
          data: data as RequiredDataFromCollectionSlug<'entries'>,
          context,
        })
    if (ru) {
      await payload.update({
        collection: 'entries',
        id: created.id,
        locale: 'ru',
        draft,
        data: ru,
        context,
      })
    }
  }
}
