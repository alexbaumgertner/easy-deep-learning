import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'

import { UnsubscribeForm } from '@/components/UnsubscribeForm/UnsubscribeForm'
import { routing } from '@/i18n/routing'

import styles from './page.module.css'

type PageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ token?: string | string[] }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'Unsubscribe' })
  // A personal link: keep it out of search results.
  return { title: t('title'), robots: { index: false, follow: false } }
}

export default async function UnsubscribePage({ params, searchParams }: PageProps) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return null
  const t = await getTranslations({ locale, namespace: 'Unsubscribe' })
  const { token } = await searchParams
  const value = typeof token === 'string' ? token : ''

  return (
    <article className={styles.page}>
      <h1 className={styles.title}>{t('title')}</h1>
      {value ? (
        <>
          <p className={styles.lead}>{t('lead')}</p>
          <UnsubscribeForm token={value} />
        </>
      ) : (
        <p className={styles.lead}>{t('noToken')}</p>
      )}
    </article>
  )
}
