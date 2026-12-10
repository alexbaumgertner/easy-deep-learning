import type { Payload } from 'payload'

import type { SourceData } from './schema'

// Framework-free: used by scripts/import-sources.ts and the int tests.

export type ImportResult = { created: number; updated: number }

/**
 * Upserts sources by `key`. Only CSV columns are written, so admin-only fields (`active`) survive a
 * re-import. Hidden admin context: no visitor input reaches this function.
 */
export async function importSources(
  payload: Payload,
  sources: SourceData[],
): Promise<ImportResult> {
  const result: ImportResult = { created: 0, updated: 0 }
  for (const data of sources) {
    const { docs } = await payload.find({
      collection: 'sources',
      where: { key: { equals: data.key } },
      limit: 1,
      depth: 0,
    })
    const existing = docs[0]
    if (existing) {
      await payload.update({ collection: 'sources', id: existing.id, data })
      result.updated++
    } else {
      await payload.create({ collection: 'sources', data })
      result.created++
    }
  }
  return result
}
