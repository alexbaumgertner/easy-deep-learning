import { useTranslations } from 'next-intl'

import type { EvidenceLevel } from '@/features/entries/constants'

import styles from './EvidenceBadge.module.css'

type EvidenceBadgeProps = { level: EvidenceLevel; showMeaning?: boolean }

/** The A–D level as a badge; the meaning in words is always available to assistive tech. */
export function EvidenceBadge({ level, showMeaning = false }: EvidenceBadgeProps) {
  const t = useTranslations('Evidence')
  return (
    <span className={styles.wrap}>
      <span className={styles.badge} data-level={level}>
        {t('label', { level })}
      </span>
      {showMeaning ? (
        <span className={styles.meaning}>{t(`levels.${level}`)}</span>
      ) : (
        <span className="visually-hidden">{t(`levels.${level}`)}</span>
      )}
    </span>
  )
}
