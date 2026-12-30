import { expect, it } from 'vitest'
import { canonDuoRoster } from './migrate-soul-duos.mjs'

it('prevents refresh of historical duo placements', () => {
  expect(() => canonDuoRoster()).toThrow(/retired/)
})
