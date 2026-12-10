import { useTranslations } from 'next-intl'

import { growToMiddleUrl, siteConfig } from '@/config/site'

import styles from './SiteFooter.module.css'

export function SiteFooter() {
  const t = useTranslations('Footer')

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.term}>{t('term')}</p>
        <p className={styles.muted}>{t('scale')}</p>
        <div className={styles.row}>
          <p>
            © {new Date().getFullYear()} {siteConfig.name}
          </p>
          <p>
            {t.rich('practice', {
              link: (chunks) => (
                <a href={growToMiddleUrl} rel="noopener">
                  {chunks}
                </a>
              ),
            })}
          </p>
        </div>
      </div>
    </footer>
  )
}
