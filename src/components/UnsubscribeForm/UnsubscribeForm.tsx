'use client'

import { useTranslations } from 'next-intl'
import { useActionState } from 'react'

import { unsubscribeAction } from '@/features/digest/actions'
import { initialUnsubscribeState } from '@/features/digest/schema'

import styles from './UnsubscribeForm.module.css'

/** A button, not an automatic action: mail scanners open links, only people press buttons. */
export function UnsubscribeForm({ token }: { token: string }) {
  const t = useTranslations('Unsubscribe')
  const [state, formAction, isPending] = useActionState(unsubscribeAction, initialUnsubscribeState)

  if (state.status === 'success') {
    return (
      <p className={styles.success} role="status">
        {t('success')}
      </p>
    )
  }

  return (
    <form action={formAction} className={styles.form}>
      <input type="hidden" name="token" value={token} />
      <button type="submit" className={styles.button} disabled={isPending}>
        {isPending ? t('pending') : t('submit')}
      </button>
      <p className={styles.error} role="alert">
        {state.status === 'error' ? t(`errors.${state.error}`) : null}
      </p>
    </form>
  )
}
