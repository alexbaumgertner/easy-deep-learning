import { z } from 'zod'

export const unsubscribeSchema = z.object({
  token: z.string().trim().min(10).max(100),
})

/** Codes, not copy: the page translates them (messages/<locale>.json → Unsubscribe.errors). */
export type UnsubscribeError = 'invalid_link' | 'server'

export type UnsubscribeState =
  { status: 'idle' } | { status: 'success' } | { status: 'error'; error: UnsubscribeError }

export const initialUnsubscribeState: UnsubscribeState = { status: 'idle' }
