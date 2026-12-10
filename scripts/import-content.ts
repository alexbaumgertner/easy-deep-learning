import './load-env'

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

import { getPayload } from 'payload'

import { importContent } from '../src/features/content/import'
import { markdownConverter } from '../src/features/content/markdown'
import { isContentError, parseContentFile, type ContentFile } from '../src/features/content/schema'
import { canSeed } from '../src/lib/database-target'
import { env } from '../src/lib/env'
import config from '../src/payload.config'

// Usage: pnpm content:import [dir]   (default: content/, files at <locale>/<rubric>/<slug>.md)
// Local database or a Vercel Preview build only; production is a deliberate human step.
function markdownFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return markdownFiles(path)
    return name.endsWith('.md') && !name.startsWith('_') && name !== 'README.md' ? [path] : []
  })
}

async function main() {
  if (!canSeed({ ...process.env, DATABASE_URL: env.DATABASE_URL })) {
    throw new Error(
      'content:import runs only against a local database or on a Vercel Preview build.',
    )
  }
  const dir = process.argv[2] ?? 'content'
  const parsed = markdownFiles(dir).map((path) =>
    parseContentFile(relative(dir, path), readFileSync(path, 'utf8')),
  )
  const files = parsed.filter((item): item is ContentFile => !isContentError(item))
  const invalid = parsed.filter(isContentError)

  const payload = await getPayload({ config })
  const result = await importContent(payload, files, await markdownConverter(payload))
  for (const error of [...invalid, ...result.errors]) {
    console.warn(`Skipped ${error.path}: ${error.fields.join(', ')}`)
  }
  payload.logger.info(
    `Content: ${result.created.length} created, ${result.updated.length} updated, ` +
      `${invalid.length + result.errors.length} skipped (${dir})`,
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
