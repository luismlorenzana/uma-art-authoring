import { describe, expect, it } from 'vitest'
import { farmExpressions, planFarmExpressions, readActorExpressionExceptions, readReviewManifest, readSceneRequirements, standardExpressionReviews } from './farm-expression-plan.js'

const standardLooks = Object.keys(standardExpressionReviews)
const legacyLooks = [...standardLooks, 'pajamas-playful', 'wedding-night']

describe('Farm scene-based expression reviews', () => {
  it('plans the game packet minimums for the regular wardrobe', () => {
    expect(standardLooks).toHaveLength(10)
    const standard = planFarmExpressions({ outfits: standardLooks })
    expect(standard.minimumReviews).toBe(106)
    expect(standard.rows.map(row => [row.outfit, row.expressions.length])).toEqual([
      ['spring', 15], ['summer', 15], ['fall', 15], ['winter', 15], ['farm-work', 12],
      ['garden-party', 7], ['kimono', 8], ['dinner', 7], ['wedding', 5], ['swimsuit', 7],
    ])
    expect(standard.rows.find(row => row.outfit === 'swimsuit')?.expressions).toContain('thinking')
    expect(standard.rows.find(row => row.outfit === 'swimsuit')?.expressions).toContain('shy')

  })
  it('leaves retired numbered outfits in the manifest without asking for reviews', () => {
    const manifest = { outfits: ['pajamas-3', 'pajamas-5', 'pajamas-8'] }
    expect(planFarmExpressions(manifest).rows.map(row => row.outfit)).toEqual([])
    expect(manifest.outfits).toEqual(['pajamas-3', 'pajamas-5', 'pajamas-8'])
  })
  it('carries an existing complete approval forward without pruning images or expressions', () => {
    const manifest = { outfits: legacyLooks, assets: legacyLooks.map(outfit => ({ outfit, neutralOwnerApproved: true, outputs: farmExpressions.filter(e => e !== 'neutral').map(expression => ({ expression, ownerApproved: true })) })), faces: farmExpressions.filter(e => e !== 'neutral').map(expression => ({ expression })) }
    const before = structuredClone(manifest), plan = planFarmExpressions(manifest)
    expect(plan.minimumReviews).toBe(106)
    expect(plan.plannedReviews).toBe(160)
    expect(plan.carriedForwardAdditional).toBe(54)
    expect(plan.rows.every(r => !r.pendingOwnerApproval.length && !r.missingCompositions.length && !r.missingSharedFaces.length)).toBe(true)
    expect(manifest).toEqual(before)
    expect(plan.approvalGranted).toBe(false)
    expect(plan.pixelVerificationPerformed).toBe(false)
  })
  it('adds expressions for an actual scene and requires a mapping for an unfamiliar outfit', () => {
    expect(planFarmExpressions({ outfits: ['swimsuit'] }, { swimsuit: ['surprised'] }).minimumReviews).toBe(8)
    expect(() => planFarmExpressions({ outfits: ['orchard-visit'] })).toThrow(/explicit outfit mapping/)
    expect(planFarmExpressions({ outfits: ['orchard-visit'] }, { 'orchard-visit': ['happy'] }).rows[0]?.expressions).toEqual(['neutral', 'happy'])
    expect(() => planFarmExpressions({ outfits: ['swimsuit'] }, { winter: ['angry'] })).toThrow(/unselected outfit/)
    expect(() => planFarmExpressions({ outfits: ['constructor'] })).toThrow(/explicit outfit mapping/)
  })
  it('distinguishes a missing review from a review still awaiting the owner', () => {
    const plan = planFarmExpressions(readReviewManifest({ outfits: ['wedding'], assets: [{ outfit: 'wedding', neutralOwnerApproved: true, outputs: [{ expression: 'tender', ownerApproved: false }] }], faces: [{ expression: 'tender' }] }))
    expect(plan.rows[0]?.missingCompositions).toEqual(['happy', 'loving', 'tearful-joy'])
    expect(plan.rows[0]?.pendingOwnerApproval).toEqual(['happy', 'tender', 'loving', 'tearful-joy'])
    expect(plan.rows[0]?.missingSharedFaces).toEqual(['happy', 'loving', 'tearful-joy'])
  })
  it('keeps the shipped face per outfit and distinguishes unlisted actors from audited empty rows', () => {
    const exception = { outfit: 'dinner', requested: 'embarrassed', shippedFace: 'flustered', baselineFace: 'shy',
      cues: 2, milestoneCues: 0, sceneIds: ['invented-dinner'], review: 'same-mood' }
    const receipt = { schemaVersion: 1, kind: 'farm-expression-exceptions', storyRelease: 'invented-release',
      actors: { 9900001: [exception], 9900002: [] } }
    const audited = readActorExpressionExceptions(receipt, '9900001')
    const plan = planFarmExpressions(readReviewManifest({ outfits: ['dinner', 'kimono'], faces: [
      { expression: 'flustered', outfitScope: ['dinner'] }, { expression: 'shy' },
    ] }), { kimono: ['flustered'] }, audited)
    const [dinner, kimono] = plan.rows
    expect(plan.storyRelease).toBe('invented-release')
    expect(dinner?.exceptions).toEqual([exception])
    expect(dinner?.minimumExpressions).toContain('flustered')
    expect(dinner?.reusableFaceCandidates).toContain('flustered')
    expect(dinner?.skipForNewArt).not.toContain('flustered')
    expect(dinner?.skipForNewArt).toContain('embarrassed')
    expect(kimono?.exceptions).toEqual([])
    expect(kimono?.missingSharedFaces).toContain('flustered')
    expect(kimono?.reusableFaceCandidates).toContain('shy')
    expect(readActorExpressionExceptions(receipt, '9900002').entries).toEqual([])
    expect(() => readActorExpressionExceptions(receipt, '9900003')).toThrow(/No audited expression coverage/)
    expect(() => readActorExpressionExceptions({ ...receipt, actors: { 9900001: [exception, exception] } }, '9900001')).toThrow(/Repeated cue/)
  })
  it('prefers a scoped face to a shared face and reports ambiguous eligible bindings', () => {
    const faces = [{ expression: 'happy' }, { expression: 'happy', outfitScope: ['winter'] }]
    const plan = planFarmExpressions(readReviewManifest({ outfits: ['winter'], faces }))
    expect(plan.rows[0]?.reusableFaceCandidates).toContain('happy')
    const duplicate = planFarmExpressions(readReviewManifest({ outfits: ['winter'], faces: [...faces, faces[1]] }))
    expect(duplicate.rows[0]?.reusableFaceCandidates).not.toContain('happy')
    expect(duplicate.rows[0]?.ambiguousFaces).toEqual(['happy'])
  })
  it('rejects duplicate and malformed inputs rather than guessing coverage', () => {
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'winter' }] })).toThrow()
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'spring' }, { outfit: 'spring' }] })).toThrow(/More than one base/)
    expect(() => readReviewManifest({ outfits: ['spring'], assets: [{ outfit: 'spring', outputs: [{ expression: 'neutral' }] }] })).toThrow(/non-neutral/)
    expect(() => readSceneRequirements({ spring: 'happy' })).toThrow()
  })
})
