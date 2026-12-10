// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath }))

import { afterChange, afterDelete, pathsToRevalidate, rubricGroups } from '@/collections/Entries'
import { RUBRICS } from '@/features/entries/constants'

type HookArgs = Parameters<typeof afterChange>[0]
const req = (context: Record<string, unknown> = {}) => ({ context }) as unknown as HookArgs['req']

describe('entries: rubric fields', () => {
  const groupFor = {
    research: 'research',
    myths: 'myth',
    tools: 'tool',
    courses: 'course',
    news: 'news',
  }

  it.each(Object.entries(groupFor))('shows the %s fields only for that rubric', (rubric, group) => {
    const field = rubricGroups.find((g) => g.name === group)
    const condition = field?.admin.condition
    expect(condition).toBeTypeOf('function')
    for (const other of RUBRICS) {
      const shown = condition?.({ rubric: other }, {}, {
        blockData: {},
        operation: 'update',
        path: [],
        user: null,
      } as never)
      expect(shown).toBe(other === rubric)
    }
  })
})

describe('entries: revalidation', () => {
  beforeEach(() => revalidatePath.mockClear())

  it('revalidates home and the entry page in every locale', () => {
    expect(pathsToRevalidate({ rubric: 'research', slug: 'deep-vs-surface' }).sort()).toEqual([
      '/en',
      '/en/research/deep-vs-surface',
      '/ru',
      '/ru/research/deep-vs-surface',
    ])
  })

  it('also revalidates the old path when the slug or rubric changed', () => {
    expect(
      pathsToRevalidate({ rubric: 'myths', slug: 'new' }, { rubric: 'research', slug: 'old' }),
    ).toEqual(expect.arrayContaining(['/en/myths/new', '/en/research/old', '/ru/research/old']))
  })

  it('revalidates on publish and unpublish, not on saving a never-published draft', () => {
    const doc = { rubric: 'research', slug: 'x', _status: 'published' }
    afterChange({ doc, previousDoc: { ...doc, _status: 'draft' }, req: req() } as HookArgs)
    expect(revalidatePath).toHaveBeenCalledWith('/ru/research/x')

    revalidatePath.mockClear()
    afterChange({ doc: { ...doc, _status: 'draft' }, previousDoc: doc, req: req() } as HookArgs)
    expect(revalidatePath).toHaveBeenCalled()

    revalidatePath.mockClear()
    afterChange({
      doc: { ...doc, _status: 'draft' },
      previousDoc: { ...doc, _status: 'draft' },
      req: req(),
    } as HookArgs)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('skips revalidation when req.context.disableRevalidate is set', () => {
    const doc = { rubric: 'research', slug: 'x', _status: 'published' }
    afterChange({ doc, previousDoc: doc, req: req({ disableRevalidate: true }) } as HookArgs)
    afterDelete({ doc, req: req({ disableRevalidate: true }) } as Parameters<typeof afterDelete>[0])
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
