import { useTranslations } from 'next-intl'

import { EvidenceBadge } from '@/components/EvidenceBadge/EvidenceBadge'
import { groupByRubric } from '@/features/entries/constants'
import { Link } from '@/i18n/navigation'
import type { Entry } from '@/payload-types'

import styles from './ReadingList.module.css'

type ReadingListProps = { entries: Entry[] }

/** Reading-list entries grouped by rubric: title link, one line "why read", level badge. */
export function ReadingList({ entries }: ReadingListProps) {
  const t = useTranslations('Rubrics')
  return (
    <div className={styles.groups}>
      {groupByRubric(entries).map(([rubric, items]) => (
        <section key={rubric} aria-labelledby={`reading-${rubric}`} className={styles.group}>
          <h3 id={`reading-${rubric}`} className={styles.groupTitle}>
            {t(rubric)}
          </h3>
          <ul className={styles.list}>
            {items.map((entry) => (
              <li key={entry.id} className={styles.item}>
                <Link href={`/${entry.rubric}/${entry.slug}`} className={styles.title}>
                  {entry.title}
                </Link>
                {entry.readingList?.note ? (
                  <p className={styles.note}>{entry.readingList.note}</p>
                ) : null}
                {entry.evidenceLevel ? <EvidenceBadge level={entry.evidenceLevel} /> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
