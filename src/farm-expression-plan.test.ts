import { expect, it } from 'vitest'
import { planFarmExpressions } from './farm-expression-plan.js'
import { faceEmoteExpressions } from './spring-emotes.js'

it('plans the shared eleven-key set once for every wardrobe, regardless of repeated Spring slots', () => {
  const looks = ['spring', 'winter', 'spring', 'wedding', 'pajamas', 'farm-work']
  const copy = [...looks]
  const plan = planFarmExpressions(looks)
  expect(plan.rows).toEqual([{outfit:'spring',expressions:faceEmoteExpressions}])
  expect(plan.minimumReviews).toBe(11)
  expect(plan.plannedReviews).toBe(11)
  expect(plan.approvalGranted).toBe(false)
  expect(plan.pixelVerificationPerformed).toBe(false)
  expect(looks).toEqual(copy)
})
it.each(['summer','pajamas','wedding','wedding-night','wedding-anniversary-1','farm-work','garden-party'])('never opens a second set for %s', outfit => {
  expect(planFarmExpressions([outfit]).rows).toEqual([])
})
