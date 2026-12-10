import crypto from 'node:crypto'

// Framework-free: the cron route, the unsubscribe action and tests use it.
// Token = `<signup id>.<HMAC>`; the HMAC key is derived from PAYLOAD_SECRET for this purpose only.

const sign = (id: string, secret: string) =>
  crypto.createHmac('sha256', `unsubscribe:${secret}`).update(id).digest('base64url')

export function unsubscribeToken(id: number | string, secret: string): string {
  return `${id}.${sign(String(id), secret)}`
}

/** The signup id the token was issued for, or null when it is malformed or tampered with. */
export function verifyUnsubscribeToken(token: string, secret: string): number | null {
  const match = /^(\d{1,12})\.([\w-]{43})$/.exec(token.trim())
  if (!match?.[1] || !match[2]) return null
  const expected = Buffer.from(sign(match[1], secret))
  const given = Buffer.from(match[2])
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null
  return Number(match[1])
}
