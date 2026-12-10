import 'server-only'

import type { Payload } from 'payload'

import { verifyUnsubscribeToken } from './token'

/** Marks the signup unsubscribed. False for an invalid token or an unknown signup. Idempotent. */
export async function unsubscribe(payload: Payload, token: string, secret: string) {
  const id = verifyUnsubscribeToken(token, secret)
  if (id === null) return false
  const signup = await payload.findByID({
    collection: 'waitlist-signups',
    id,
    depth: 0,
    disableErrors: true,
  })
  if (!signup) return false
  if (!signup.unsubscribedAt) {
    await payload.update({
      collection: 'waitlist-signups',
      id,
      data: { unsubscribedAt: new Date().toISOString() },
    })
  }
  return true
}
