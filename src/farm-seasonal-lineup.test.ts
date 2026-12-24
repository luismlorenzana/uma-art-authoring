import { expect, it } from 'vitest'
import { farmSeasonalLowerGarment, farmSeasonalVariantFor, farmSeasons, parseFarmSeasonalLineup } from './farm-seasonal-lineup.js'

const digest = 'a'.repeat(64)
function fixture() {
  return { schemaVersion: 1, kind: 'farm-uma-pinned-seasonal-outfit-lineup', board: 'uma', tier: 'T1', rankerRevision: 2,
    review: 'uma-farm/roster/outfit-reviews/spring/example/review.html', slots: Array.from({ length: 10 }, (_, index) => {
      const spot = index + 1
      const dir = `uma-farm/roster/characters/fixture-${spot}/v001/candidate`
      const version = 'v001', study = `${dir}/study.json`
      const seasons: Record<string, Record<string, unknown>> = Object.fromEntries(farmSeasons.map(season => {
        const image = { path: `${dir}/${season}.png`, sha256: digest, width: 8, height: 10 }
        return [season, season === 'winter'
          ? { status: 'pinned', version, study, pattern: image, approval: { status: 'approved', by: 'owner', imageSha256: digest } }
          : { status: 'awaiting-owner-review', version, study, candidate: image }]
      }))
      return { spot, variantId: farmSeasonalVariantFor(spot), sourceVariantId: 'GENVAR02', actorId: `fixture-${spot}`,
        lowerFamily: spot % 2 ? 'skirt' : 'shorts', seasons }
    }) }
}

it('uses ten within-tier slots, independent of the source design and approval state', () => {
  const data = fixture()
  data.slots.reverse()
  const { variants } = parseFarmSeasonalLineup(data)
  const sixth = variants[5]!
  expect(variants.map(slot => slot.variantId)).toEqual(['VAR01', 'VAR02', 'VAR03', 'VAR04', 'VAR05', 'VAR06', 'VAR07', 'VAR08', 'VAR09', 'VAR10'])
  expect(sixth.sourceVariantId).toBe('GENVAR02')
  expect(sixth.seasons.winter.status).toBe('pinned')
  expect(sixth.seasons.summer.status).toBe('awaiting-owner-review')
  expect(farmSeasonalLowerGarment(sixth, 'winter')).toBe('tapered trousers')
  expect(farmSeasonalLowerGarment(sixth, 'summer')).toBe('shorts')
  expect(farmSeasonalLowerGarment(variants[0]!, 'fall')).toBe('skirt over opaque tights')
  expect(() => farmSeasonalVariantFor(11)).toThrow()
})

it('accepts canon construction IDs with or without an active comparison page', () => {
  const data = fixture()
  const canon = {
    ...data,
    board: 'group-1',
    review: undefined,
    slots: data.slots.map(slot => ({ ...slot, sourceVariantId: 'GROUP-2VAR02' })),
  }
  const { review, variants } = parseFarmSeasonalLineup(canon)
  expect(review).toBeUndefined()
  expect(variants[0]?.sourceVariantId).toBe('GROUP-2VAR02')
  expect(variants[0]?.seasons.winter.image.sha256).toBe(digest)
  expect(() => parseFarmSeasonalLineup({ ...canon, review: '../../old-review.html' })).toThrow(/seasonal lineup/)
})

it('rejects mismatched approval hashes, repeated spots, and unrelated version paths', () => {
  const wrongApproval = fixture()
  wrongApproval.slots[0]!.seasons.winter!.approval = { status: 'approved', by: 'owner', imageSha256: 'b'.repeat(64) }
  expect(() => parseFarmSeasonalLineup(wrongApproval)).toThrow(/approval does not match/)
  const repeatedSpot = fixture()
  repeatedSpot.slots[1] = repeatedSpot.slots[0]!
  expect(() => parseFarmSeasonalLineup(repeatedSpot)).toThrow(/lineup slot/)
  const wrongVersion = fixture()
  wrongVersion.slots[0]!.seasons.spring!.study = 'uma-farm/roster/characters/fixture-1/v002/candidate/study.json'
  expect(() => parseFarmSeasonalLineup(wrongVersion)).toThrow(/seasonal reference/)
})
