'use server'

import { env } from '@/lib/env'
import { captureServerError, monitorAction } from '@/lib/monitoring/server'
import { getPayloadClient } from '@/lib/payload'

import { unsubscribeSchema, type UnsubscribeState } from './schema'
import { unsubscribe } from './service'

export async function unsubscribeAction(
  _prev: UnsubscribeState,
  formData: FormData,
): Promise<UnsubscribeState> {
  return monitorAction('unsubscribeAction', async () => {
    const parsed = unsubscribeSchema.safeParse({ token: formData.get('token') ?? '' })
    if (!parsed.success) return { status: 'error', error: 'invalid_link' }
    try {
      const payload = await getPayloadClient()
      const done = await unsubscribe(payload, parsed.data.token, env.PAYLOAD_SECRET)
      return done ? { status: 'success' } : { status: 'error', error: 'invalid_link' }
    } catch (error) {
      await captureServerError(error, 'unsubscribe')
      return { status: 'error', error: 'server' }
    }
  })
}
