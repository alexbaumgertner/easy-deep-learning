import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { EvidenceBadge } from '@/components/EvidenceBadge/EvidenceBadge'
import { SourcesTable } from '@/components/SourcesTable/SourcesTable'
import { getEntry } from '@/features/entries/queries'
import { alternatesFor } from '@/i18n/alternates'
import { defaultLocale } from '@/i18n/locales'
import { routing } from '@/i18n/routing'
import { formatDate } from '@/lib/format'
import type { Entry } from '@/payload-types'

import styles from './page.module.css'

// Published entries are revalidated by the collection hook; this is the safety net.
export const revalidate = 3600

// This route sits in its own group, without the (site) loading.tsx: with a loading boundary,
// notFound() streams as HTTP 200 instead of 404.

type PageProps = { params: Promise<{ locale: string; rubric: string; slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, rubric, slug } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const found = await getEntry({ rubric, slug, locale })
  if (!found) return {}
  return {
    title: found.entry.title,
    description: found.entry.tldr,
    alternates: alternatesFor(`/${rubric}/${slug}`, locale),
  }
}

type Row = { label: string; value: string }

/** The rubric's own fields as label/value rows, skipping empty ones. */
async function detailRows(entry: Entry, locale: (typeof routing.locales)[number]): Promise<Row[]> {
  const t = await getTranslations({ locale, namespace: 'Entry' })
  const rows: Array<[string, string | null | undefined]> = []
  if (entry.rubric === 'research' && entry.research) {
    const r = entry.research
    rows.push(
      [t('fields.design'), r.design ? t(`designs.${r.design}`) : null],
      [t('fields.sample'), r.sample],
      [t('fields.effectSize'), r.effectSize],
      [t('fields.limitations'), r.limitations],
      [t('fields.notProven'), r.notProven],
    )
  } else if (entry.rubric === 'myths' && entry.myth) {
    const m = entry.myth
    rows.push(
      [t('fields.statement'), m.statement],
      [t('fields.verdict'), m.verdict ? t(`verdicts.${m.verdict}`) : null],
      [t('fields.origin'), m.origin],
    )
  } else if (entry.rubric === 'tools' && entry.tool) {
    const tool = entry.tool
    rows.push(
      [t('fields.mechanism'), tool.mechanism],
      [t('fields.independentEvidence'), tool.independentEvidence],
      [t('fields.price'), tool.price],
      [t('fields.platforms'), tool.platforms?.join(', ')],
    )
  } else if (entry.rubric === 'courses' && entry.course) {
    const c = entry.course
    rows.push(
      [t('fields.audience'), c.audience],
      [t('fields.designChecklist'), c.designChecklist?.map((k) => t(`checklist.${k}`)).join(', ')],
      [t('fields.price'), c.price],
      [t('fields.language'), c.language],
    )
  } else if (entry.rubric === 'news' && entry.news) {
    const n = entry.news
    rows.push(
      [t('fields.eventType'), n.eventType ? t(`eventTypes.${n.eventType}`) : null],
      [t('fields.whyItMatters'), n.whyItMatters],
    )
  }
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []))
}

export default async function EntryPage({ params }: PageProps) {
  const { locale, rubric, slug } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const found = await getEntry({ rubric, slug, locale })
  if (!found) notFound()
  const { entry, translated } = found

  const [t, tRubric, tPop, rows] = await Promise.all([
    getTranslations({ locale, namespace: 'Entry' }),
    getTranslations({ locale, namespace: 'Rubrics' }),
    getTranslations({ locale, namespace: 'Populations' }),
    detailRows(entry, locale),
  ])
  const contentLang = translated ? locale : defaultLocale

  return (
    <article className={styles.page}>
      {translated ? null : (
        <p className={styles.notice} role="note">
          {t('untranslated')}
        </p>
      )}
      <header className={styles.header} lang={contentLang}>
        <p className={styles.rubric}>{tRubric(entry.rubric)}</p>
        <h1 className={styles.title}>{entry.title}</h1>
        {entry.evidenceLevel ? <EvidenceBadge level={entry.evidenceLevel} showMeaning /> : null}
        {entry.populations?.length ? (
          <p className={styles.muted}>
            {t('studied', { groups: entry.populations.map((p) => tPop(p)).join(', ') })}
          </p>
        ) : null}
      </header>

      <div className={styles.content} lang={contentLang}>
        <section className={styles.tldr} aria-labelledby="tldr">
          <h2 id="tldr" className={styles.label}>
            {t('tldr')}
          </h2>
          <p>{entry.tldr}</p>
        </section>

        {entry.forBeginners ? (
          <section className={styles.beginners} aria-labelledby="for-beginners">
            <h2 id="for-beginners" className={styles.label}>
              {t('forBeginners')}
            </h2>
            <p>{entry.forBeginners}</p>
          </section>
        ) : null}

        {entry.body ? <RichText data={entry.body} className={styles.body} /> : null}

        {rows.length ? (
          <section aria-labelledby="details">
            <h2 id="details">{t('details')}</h2>
            <dl className={styles.details}>
              {rows.map((row) => (
                <div key={row.label} className={styles.detail}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
      </div>

      {entry.sources?.length ? (
        <section className={styles.sources} aria-labelledby="sources">
          <h2 id="sources">{t('sources')}</h2>
          <SourcesTable sources={entry.sources} />
          {entry.reviewedAt ? (
            <p className={styles.muted}>
              {t('checkedOn', { date: formatDate(entry.reviewedAt, locale) })}
            </p>
          ) : null}
        </section>
      ) : null}

      {entry.practiceUrl ? (
        <p>
          <a href={entry.practiceUrl} rel="noopener">
            {t('practice')}
          </a>
        </p>
      ) : null}
    </article>
  )
}
