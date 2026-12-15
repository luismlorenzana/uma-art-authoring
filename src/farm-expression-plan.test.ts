import { describe, expect, it } from 'vitest'
import { additionalFarmLooks, farmExpressions, planFarmExpressions, readActorExpressionExceptions, readReviewManifest, readSceneRequirements, standardExpressionReviews } from './farm-expression-plan.js'

const standardLooks = Object.keys(standardExpressionReviews)
const legacyLooks = [...standardLooks, 'pajamas-playful', 'wedding-night']

describe('Farm scene-based expression reviews', () => {
  it('plans the game packet minimums for standard and numbered looks', () => {
    expect(standardLooks).toHaveLength(10)
    const standard = planFarmExpressions({ outfits: standardLooks })
    expect(standard.minimumReviews).toBe(106)
    expect(standard.rows.map(row => [row.outfit, row.expressions.length])).toEqual([
      ['spring', 15], ['summer', 15], ['fall', 15], ['winter', 15], ['farm-work', 12],
      ['garden-party', 7], ['kimono', 8], ['dinner', 7], ['wedding', 5], ['swimsuit', 7],
    ])
    expect(standard.rows.find(row => row.outfit === 'swimsuit')?.expressions).toContain('thinking')
    expect(standard.rows.find(row => row.outfit === 'swimsuit')?.expressions).toContain('shy')
    expect(additionalFarmLooks.filter(outfit => outfit.startsWith('pajamas-'))).toEqual(['pajamas-1', 'pajamas-2', 'pajamas-5', 'pajamas-9', 'pajamas-10'])
    const added = planFarmExpressions({ outfits: additionalFarmLooks })
    expect(added.minimumReviews).toBe(40)
    expect(added.rows.find(r => r.outfit === 'pajamas-1')?.expressions).toHaveLength(10)
    expect(added.rows.find(r => r.outfit === 'wedding-anniversary-1')?.expressions).toEqual(['neutral', 'shy', 'flustered', 'tender', 'loving', 'sleepy'])
    expect(added.rows.filter(r => !r.outfit.endsWith('-1')).every(r => r.expressions.join(',') === 'neutral,tender,loving')).toBe(true)
    const full = planFarmExpressions({ outfits: [...standardLooks, ...additionalFarmLooks] })
    expect(full.minimumReviews).toBe(146)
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
    expect(plan.minimumReviews).toBe(122)
    expect(plan.plannedReviews).toBe(192)
    expect(plan.carriedForwardAdditional).toBe(70)
    expect(plan.rows.every(r => !r.pendingOwnerApproval.length && !r.missingCompositions.length && !r.missingSharedFaces.length)).toBe(true)
    expect(manifest).toEqual(before)
    expect(plan.approvalGranted).toBe(false)
    expect(plan.pixelVerificationPerformed).toBe(false)
  })
  it('adds expressions for an actual scene and requires a mapping for an unfamiliar outfit', () => {
    expect(planFarmExpressions({ outfits: ['swimsuit'] }, { swimsuit: ['surprised'] }).minimumReviews).toBe(8)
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
