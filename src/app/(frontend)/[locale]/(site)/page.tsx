import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'

import { ReadingList } from '@/components/ReadingList/ReadingList'
import { WaitlistForm } from '@/components/WaitlistForm/WaitlistForm'
import { getReadingList } from '@/features/entries/queries'
import { alternatesFor } from '@/i18n/alternates'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

import styles from './page.module.css'

export const revalidate = 3600

type PageProps = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  return { alternates: alternatesFor('/', locale) }
}

export default async function HomePage({ params }: PageProps) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return null
  const [t, readingList] = await Promise.all([
    getTranslations({ locale, namespace: 'Home' }),
    getReadingList(locale),
  ])

  return (
    <>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>{t('eyebrow')}</p>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.lead}>{t('lead')}</p>
        <p className={styles.termNote}>
          {t.rich('termNote', {
            strong: (chunks) => <strong>{chunks}</strong>,
            link: (chunks) => (
              <Link href="/about" className={styles.more}>
                {chunks}
              </Link>
            ),
          })}
        </p>
      </section>

      {readingList.length ? (
        <section id="reading-list" className={styles.section} aria-labelledby="reading-title">
          <h2 id="reading-title" className={styles.sectionTitle}>
            {t('readingListTitle')}
          </h2>
          <p className={styles.sectionLead}>{t('readingListLead')}</p>
          <ReadingList entries={readingList} />
        </section>
      ) : null}

      <section id="digest" className={styles.section} aria-labelledby="digest-title">
        <div className={styles.digest}>
          <h2 id="digest-title" className={styles.sectionTitle}>
            {t('digestTitle')}
          </h2>
          <p className={styles.sectionLead}>{t('digestBody')}</p>
          <WaitlistForm source="digest" />
          <p className={styles.note}>{t('note')}</p>
        </div>
      </section>
    </>
  )
}
