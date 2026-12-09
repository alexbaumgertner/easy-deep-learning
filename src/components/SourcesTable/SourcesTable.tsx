import { useTranslations } from 'next-intl'

import type { Entry } from '@/payload-types'

import styles from './SourcesTable.module.css'

type SourcesTableProps = { sources: NonNullable<Entry['sources']> }

/** Citation, type, sample and level of every source; scrolls inside its box on narrow screens. */
export function SourcesTable({ sources }: SourcesTableProps) {
  const t = useTranslations('Entry')
  return (
    // Focusable so keyboard users can scroll it (axe: scrollable-region-focusable).
    <div className={styles.scroll} tabIndex={0} role="region" aria-label={t('sourcesCaption')}>
      <table className={styles.table}>
        <caption className="visually-hidden">{t('sourcesCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('source')}</th>
            <th scope="col">{t('type')}</th>
            <th scope="col">{t('sample')}</th>
            <th scope="col">{t('level')}</th>
          </tr>
        </thead>
        <tbody>
          {sources.map((source, index) => (
            <tr key={source.id ?? index}>
              <td>
                <a href={source.url} rel="noopener noreferrer">
                  {source.citation}
                </a>
              </td>
              <td>{source.type}</td>
              <td>{source.sample}</td>
              <td className={styles.level}>{source.level}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
