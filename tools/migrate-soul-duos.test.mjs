import { describe, expect, it } from 'vitest'
import { canonDuoRoster } from './migrate-soul-duos.mjs'

const first = 'soul-00000000-0000-4000-8000-000000000001'
const second = 'soul-00000000-0000-4000-8000-000000000002'
const member = (id, order) => ({ id, order, key: id, name: 'Fixture ' + order, tier: 'T1', role: 'character' })
const members = [member('1001', 1), member('1002', 2), member('1003', 3)]
const pairs = [
  { id: 'farm-1001-1002', members: ['1001', '1002'], owner: '1001' },
  { id: 'farm-1001-1003', members: ['1001', '1003'], owner: '1001' },
]
const previous = { members, pairs }
const migrated = { members: [member(first, 1), member(second, 2), members[2]], pairs }

describe('Farm soul duo migration', () => {
  it('rekeys both official participants and parks pairs with a retired participant', () => {
    const result = canonDuoRoster(previous, migrated, new Map([[first, 'Fern'], [second, 'Rowan']]))
    expect(result.members.map(({ id, name }) => ({ id, name }))).toEqual([{ id: first, name: 'Fern' }, { id: second, name: 'Rowan' }])
    expect(result.pairs).toEqual([{ id: 'farm-' + first + '-' + second, key: first + ':' + second, members: [first, second], owner: first }])
  })

  it('rejects an input whose participant positions changed during cutover', () => {
    const changed = { ...migrated, members: [...migrated.members].reverse() }
    expect(() => canonDuoRoster(previous, changed, new Map([[first, 'Fern'], [second, 'Rowan']]))).toThrow(/participant could not be matched/)
  })
})
