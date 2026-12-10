import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

// Story 006: no starter-template marketing copy may survive on the public site.
const LEFTOVERS = /indie starter|ship your saas|solo founder needs/i

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })
}

describe('public copy', () => {
  it('has no leftover template marketing copy', () => {
    const checked = [...files('messages'), ...files('src/app/(frontend)'), 'README.md']
    const hits = checked.filter((path) => LEFTOVERS.test(readFileSync(path, 'utf8')))
    expect(hits).toEqual([])
  })
})
