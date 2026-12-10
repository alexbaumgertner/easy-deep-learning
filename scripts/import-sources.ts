import './load-env'

import { readFileSync } from 'node:fs'

import { getPayload } from 'payload'

import { importSources } from '../src/features/sources/import'
import { parseSourcesCsv } from '../src/features/sources/schema'
import { canSeed } from '../src/lib/database-target'
import { env } from '../src/lib/env'
import config from '../src/payload.config'

// Usage: pnpm sources:import [path]   (default data/sources-registry.csv)
// Local database or a Vercel Preview build only; production is a deliberate human step.
async function main() {
  if (!canSeed({ ...process.env, DATABASE_URL: env.DATABASE_URL })) {
    throw new Error(
      'sources:import runs only against a local database or on a Vercel Preview build.',
    )
  }
  const path = process.argv[2] ?? 'data/sources-registry.csv'
  const { sources, errors } = parseSourcesCsv(readFileSync(path, 'utf8'))
  for (const error of errors) {
    console.warn(`Skipped line ${error.line} (${error.id || 'no id'}): ${error.fields.join(', ')}`)
  }

  const payload = await getPayload({ config })
  const { created, updated } = await importSources(payload, sources)
  payload.logger.info(
    `Sources: ${created} created, ${updated} updated, ${errors.length} skipped (${path})`,
  )
  await payload.destroy()
}

// Payload keeps background handles (DB pool, jobs) open, so exit explicitly.
main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error)
    process.exit(1)
  },
)
