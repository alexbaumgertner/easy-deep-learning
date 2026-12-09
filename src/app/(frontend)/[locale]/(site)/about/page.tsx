import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'

import { EvidenceBadge } from '@/components/EvidenceBadge/EvidenceBadge'
import { EVIDENCE_LEVELS } from '@/features/entries/constants'
import { alternatesFor } from '@/i18n/alternates'
import { routing } from '@/i18n/routing'
import { growToMiddleUrl, termSourceUrl } from '@/config/site'

import styles from './page.module.css'

type PageProps = { params: Promise<{ locale: string }> }

const RULES = ['sources', 'editor', 'limits', 'noMl'] as const

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'About' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: alternatesFor('/about', locale),
  }
}

export default async function AboutPage({ params }: PageProps) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return null
  const t = await getTranslations({ locale, namespace: 'About' })

  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.lead}>{t('lead')}</p>
      </header>

      <section aria-labelledby="term" className={styles.section}>
        <h2 id="term">{t('termTitle')}</h2>
        <p>
          {t.rich('termBody', {
            source: (chunks) => (
              <a href={termSourceUrl} rel="noopener noreferrer">
                {chunks}
              </a>
            ),
          })}
        </p>
      </section>

      <section aria-labelledby="scale" className={styles.section}>
        <h2 id="scale">{t('scaleTitle')}</h2>
        <p>{t('scaleBody')}</p>
        <ul className={styles.scale}>
          {EVIDENCE_LEVELS.map((level) => (
            <li key={level} className={styles.level}>
              <EvidenceBadge level={level} showMeaning />
              <p className={styles.muted}>{t(`scaleSources.${level}`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="transfer" className={styles.section}>
        <h2 id="transfer">{t('transferTitle')}</h2>
        <p>{t('transferBody')}</p>
      </section>

      <section aria-labelledby="rules" className={styles.section}>
        <h2 id="rules">{t('rulesTitle')}</h2>
        <ul className={styles.rules}>
          {RULES.map((rule) => (
            <li key={rule}>{t(`rules.${rule}`)}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="practice" className={styles.section}>
        <h2 id="practice">{t('practiceTitle')}</h2>
        <p>
          {t.rich('practiceBody', {
            link: (chunks) => (
              <a href={growToMiddleUrl} rel="noopener">
                {chunks}
              </a>
            ),
          })}
        </p>
      </section>
    </article>
  )
}
