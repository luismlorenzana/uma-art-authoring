import { describe, expect, it } from 'vitest'
import { farmExpressions, planFarmExpressions, readReviewManifest, readSceneRequirements, standardExpressionReviews } from './farm-expression-plan.js'

const standardLooks = Object.keys(standardExpressionReviews)
const legacyLooks = [...standardLooks, 'pajamas-playful', 'wedding-night']
const previouslyApprovedFaces = [...farmExpressions.filter(e => e !== 'neutral'), 'sleepy']

describe('Farm scene-based expression reviews', () => {
  it('plans the game packet minimums for the regular wardrobe', () => {
    expect(standardLooks).toHaveLength(8)
    expect(planFarmExpressions({ outfits: standardLooks }).minimumReviews).toBe(91)
    expect(planFarmExpressions({ outfits: [...standardLooks, 'pajamas-1', 'wedding-anniversary-1'] }).rows.map(row => row.outfit)).toEqual(standardLooks)
  })
  it('carries an existing complete approval forward without pruning images or expressions', () => {
    const manifest = { outfits: legacyLooks, assets: legacyLooks.map(outfit => ({ outfit, neutralOwnerApproved: true, outputs: previouslyApprovedFaces.map(expression => ({ expression, ownerApproved: true })) })), faces: previouslyApprovedFaces.map(expression => ({ expression })) }
    const before = structuredClone(manifest), plan = planFarmExpressions(manifest)
    expect(plan.minimumReviews).toBe(91)
    expect(plan.plannedReviews).toBe(128)
    expect(plan.carriedForwardAdditional).toBe(37)
    expect(plan.rows.find(r => r.outfit === 'spring')?.carriedForwardAdditional).toContain('sleepy')
    expect(plan.rows.every(r => !r.pendingOwnerApproval.length && !r.missingCompositions.length && !r.missingSharedFaces.length)).toBe(true)
    expect(manifest).toEqual(before)
    expect(plan.approvalGranted).toBe(false)
    expect(plan.pixelVerificationPerformed).toBe(false)
  })
  it('adds expressions for an actual scene and requires a mapping for an unfamiliar outfit', () => {
    expect(planFarmExpressions({ outfits: ['swimsuit'] }, { swimsuit: ['surprised'] }).minimumReviews).toBe(6)
    expect(planFarmExpressions({ outfits: ['spring', 'kimono', 'dinner'] }, { dinner: ['tender'] }).rows.map(row => row.outfit)).toEqual(['spring'])
    expect(() => planFarmExpressions({ outfits: ['orchard-visit'] })).toThrow(/explicit outfit mapping/)
    expect(planFarmExpressions({ outfits: ['orchard-visit'] }, { 'orchard-visit': ['happy'] }).rows[0]?.expressions).toEqual(['neutral', 'happy'])
    expect(planFarmExpressions({ outfits: ['pajamas-11'] }).rows).toEqual([])
    expect(() => planFarmExpressions({ outfits: ['swimsuit'] }, { winter: ['angry'] })).toThrow(/unselected outfit/)
    expect(() => planFarmExpressions({ outfits: ['constructor'] })).toThrow(/explicit outfit mapping/)
  })
  it('distinguishes a missing review from a review still awaiting the owner', () => {
    const plan = planFarmExpressions(readReviewManifest({ outfits: ['wedding'], assets: [{ outfit: 'wedding', neutralOwnerApproved: true, outputs: [{ expression: 'tender', ownerApproved: false }] }], faces: [{ expression: 'tender' }] }))
    expect(plan.rows[0]?.missingCompositions).toEqual(['happy', 'laughing', 'loving', 'tearful-joy'])
    expect(plan.rows[0]?.pendingOwnerApproval).toEqual(['happy', 'laughing', 'tender', 'loving', 'tearful-joy'])
    expect(plan.rows[0]?.missingSharedFaces).toEqual(['happy', 'laughing', 'loving', 'tearful-joy'])
  })
  it('rejects duplicate and malformed inputs rather than guessing coverage', () => {
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'winter' }] })).toThrow()
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'spring' }, { outfit: 'spring' }] })).toThrow(/More than one base/)
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'spring', outputs: [{ expression: 'neutral' }] }] })).toThrow(/non-neutral/)
    expect(() => readSceneRequirements({ spring: 'happy' })).toThrow()
  })
})
