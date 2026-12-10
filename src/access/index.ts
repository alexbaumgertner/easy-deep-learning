import type { Access } from 'payload'

export const anyone: Access = () => true

export const authenticated: Access = ({ req }) => Boolean(req.user)

export const publishedOrAuthenticated: Access = ({ req }) => {
  if (req.user) return true
  return { publishedAt: { less_than_equal: new Date().toISOString() } }
}

/** For collections with drafts (`versions.drafts`): anonymous readers see published documents only. */
export const publishedStatusOrAuthenticated: Access = ({ req }) => {
  if (req.user) return true
  return { _status: { equals: 'published' } }
}
