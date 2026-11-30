import { describe, expect, it } from 'vitest'
import { additionalFarmLooks, farmExpressions, planFarmExpressions, readReviewManifest, readSceneRequirements, standardExpressionReviews } from './farm-expression-plan.js'

const standardLooks = Object.keys(standardExpressionReviews)
const legacyLooks = [...standardLooks, 'pajamas-playful', 'wedding-night']

describe('Farm scene-based expression reviews', () => {
  it('plans the game packet minimums for standard and numbered looks', () => {
    expect(standardLooks).toHaveLength(10)
    expect(planFarmExpressions({ outfits: standardLooks }).minimumReviews).toBe(110)
    expect(additionalFarmLooks.filter(outfit => outfit.startsWith('pajamas-'))).toEqual(['pajamas-1', 'pajamas-2', 'pajamas-5', 'pajamas-9', 'pajamas-10'])
    const added = planFarmExpressions({ outfits: additionalFarmLooks })
    expect(added.minimumReviews).toBe(40)
    expect(added.rows.find(r => r.outfit === 'pajamas-1')?.expressions).toHaveLength(10)
    expect(added.rows.find(r => r.outfit === 'wedding-anniversary-1')?.expressions).toEqual(['neutral', 'shy', 'flustered', 'tender', 'loving', 'sleepy'])
    expect(added.rows.filter(r => !r.outfit.endsWith('-1')).every(r => r.expressions.join(',') === 'neutral,tender,loving')).toBe(true)
    const full = planFarmExpressions({ outfits: [...standardLooks, ...additionalFarmLooks] })
    expect(full.minimumReviews).toBe(150)
    expect(full.requiredSharedExpressions).toHaveLength(15)
  })
  it('leaves retired numbered outfits in the manifest without asking for reviews', () => {
    const manifest = { outfits: ['pajamas-3', 'pajamas-5', 'pajamas-8'] }
    expect(planFarmExpressions(manifest).rows.map(row => row.outfit)).toEqual(['pajamas-5'])
    expect(manifest.outfits).toEqual(['pajamas-3', 'pajamas-5', 'pajamas-8'])
  })
  it('carries an existing complete approval forward without pruning images or expressions', () => {
    const manifest = { outfits: legacyLooks, assets: legacyLooks.map(outfit => ({ outfit, neutralOwnerApproved: true, outputs: farmExpressions.filter(e => e !== 'neutral').map(expression => ({ expression, ownerApproved: true })) })), faces: farmExpressions.filter(e => e !== 'neutral').map(expression => ({ expression })) }
    const before = structuredClone(manifest), plan = planFarmExpressions(manifest)
    expect(plan.minimumReviews).toBe(126)
    expect(plan.plannedReviews).toBe(192)
    expect(plan.carriedForwardAdditional).toBe(66)
    expect(plan.rows.every(r => !r.pendingOwnerApproval.length && !r.missingCompositions.length && !r.missingSharedFaces.length)).toBe(true)
    expect(manifest).toEqual(before)
    expect(plan.approvalGranted).toBe(false)
    expect(plan.pixelVerificationPerformed).toBe(false)
  })
  it('adds expressions for an actual scene and requires a mapping for an unfamiliar outfit', () => {
    expect(planFarmExpressions({ outfits: ['swimsuit'] }, { swimsuit: ['surprised'] }).minimumReviews).toBe(6)
    expect(() => planFarmExpressions({ outfits: ['orchard-visit'] })).toThrow(/explicit outfit mapping/)
    expect(planFarmExpressions({ outfits: ['orchard-visit'] }, { 'orchard-visit': ['happy'] }).rows[0]?.expressions).toEqual(['neutral', 'happy'])
    expect(() => planFarmExpressions({ outfits: ['pajamas-11'] })).toThrow()
    expect(() => planFarmExpressions({ outfits: ['swimsuit'] }, { winter: ['angry'] })).toThrow(/unselected outfit/)
    expect(() => planFarmExpressions({ outfits: ['constructor'] })).toThrow(/explicit outfit mapping/)
  })
  it('adds only 27 new reviews when extending an already approved standard family', () => {
    const manifest = { outfits: [...legacyLooks, ...additionalFarmLooks.filter(outfit => outfit !== 'pajamas-1')], assets: legacyLooks.map(outfit => ({ outfit, neutralOwnerApproved: true, outputs: farmExpressions.filter(e => e !== 'neutral').map(expression => ({ expression, ownerApproved: true })) })), faces: farmExpressions.filter(e => e !== 'neutral').map(expression => ({ expression })) }
    const plan = planFarmExpressions(manifest)
    expect(plan.plannedReviews).toBe(219)
    expect(plan.rows.flatMap(r => r.pendingOwnerApproval)).toHaveLength(27)
    expect(plan.rows.flatMap(r => r.missingSharedFaces)).toHaveLength(0)
  })
  it('distinguishes a missing review from a review still awaiting the owner', () => {
    const plan = planFarmExpressions(readReviewManifest({ outfits: ['pajamas-2'], assets: [{ outfit: 'pajamas-2', neutralOwnerApproved: true, outputs: [{ expression: 'tender', ownerApproved: false }] }], faces: [{ expression: 'tender' }] }))
    expect(plan.rows[0]?.missingCompositions).toEqual(['loving'])
    expect(plan.rows[0]?.pendingOwnerApproval).toEqual(['tender', 'loving'])
    expect(plan.rows[0]?.missingSharedFaces).toEqual(['loving'])
  })
  it('rejects duplicate and malformed inputs rather than guessing coverage', () => {
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'winter' }] })).toThrow()
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'spring' }, { outfit: 'spring' }] })).toThrow(/More than one base/)
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'spring', outputs: [{ expression: 'neutral' }] }] })).toThrow(/non-neutral/)
    expect(() => readSceneRequirements({ spring: 'happy' })).toThrow()
  })
})
