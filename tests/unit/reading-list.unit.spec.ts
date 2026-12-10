import { describe, expect, it } from 'vitest'

import { groupByRubric } from '@/features/entries/constants'

describe('groupByRubric', () => {
  it('groups by rubric in the fixed rubric order and keeps the order inside a group', () => {
    const items = [
      { rubric: 'myths' as const, id: 1 },
      { rubric: 'research' as const, id: 2 },
      { rubric: 'myths' as const, id: 3 },
      { rubric: 'research' as const, id: 4 },
    ]
    expect(groupByRubric(items)).toEqual([
      ['research', [items[1], items[3]]],
      ['myths', [items[0], items[2]]],
    ])
  })

  it('returns no groups for no items', () => {
    expect(groupByRubric([])).toEqual([])
  })
})
