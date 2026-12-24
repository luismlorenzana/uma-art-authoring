import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { farmReviewVariant, outfitPngPin } from './farm-outfit-references.js'
import { identity, jsonFile, list, normalSourceFile, row } from './private-art.js'

export const farmSeasons = ['spring', 'summer', 'fall', 'winter'] as const
export type FarmSeason = typeof farmSeasons[number]
export const farmSeasonalLineupPath = 'uma-farm/work/spring/uma-t1-pinned-seasonal-lineup.json'

export function farmSeasonalVariantFor(spot: number) {
  if (!Number.isInteger(spot) || spot < 1 || spot > 10) throw new Error('A Farm seasonal spot must be from 1 to 10.')
  return `VAR${String(spot).padStart(2, '0')}`
}

export const isFarmSeason = (value: string): value is FarmSeason => farmSeasons.some(season => season === value)
const safeStudyPath = /^uma-farm\/(?:roster\/|work\/outfit-reviews\/)(?:[a-z0-9-]+\/)+v\d+\/candidate\/study\.json$/
const safeReviewPath = /^uma-farm\/(?:work|roster)\/outfit-reviews\/(?:[a-z0-9-]+\/)+review\.html$/
const versionPattern = /^v\d+$/
type OutfitPin = ReturnType<typeof outfitPngPin>
type SeasonalReference = { status: 'pinned' | 'awaiting-owner-review'; version: string; study: string; image: OutfitPin }

function seasonalReference(value: unknown, season: FarmSeason, variantId: string): SeasonalReference {
  const { status, version, pattern, candidate, study, approval } = row(value)
  if ((status !== 'pinned' && status !== 'awaiting-owner-review') || typeof version !== 'string' || !versionPattern.test(version) ||
      typeof study !== 'string' || !safeStudyPath.test(study) || !study.endsWith(`/${version}/candidate/study.json`)) {
    throw new Error(`Invalid ${variantId} ${season} seasonal reference.`)
  }
  const image = outfitPngPin(status === 'pinned' ? pattern : candidate)
  if (image.path.slice(0, image.path.lastIndexOf('/')) !== study.slice(0, study.lastIndexOf('/'))) {
    throw new Error(`The ${variantId} ${season} image and study must use the same version.`)
  }
  if (status === 'pinned') {
    const decision = row(approval)
    if (decision.status !== 'approved' || decision.by !== 'owner' || decision.imageSha256 !== image.sha256 ||
        (decision.sha256 !== undefined && decision.sha256 !== image.sha256)) {
      throw new Error(`The ${variantId} ${season} approval does not match its image.`)
    }
  }
  return { status, version, study, image }
}

export function parseFarmSeasonalLineup(value: unknown) {
  const { schemaVersion, kind, board, tier, rankerRevision, review, slots } = row(value)
  if (schemaVersion !== 1 || kind !== 'farm-uma-pinned-seasonal-outfit-lineup' || (board !== 'group-1' && board !== 'uma') || tier !== 'T1' ||
      typeof rankerRevision !== 'number' || !Number.isSafeInteger(rankerRevision) || rankerRevision < 1 ||
      (review !== undefined && (typeof review !== 'string' || !safeReviewPath.test(review)))) throw new Error('Invalid Farm seasonal lineup.')

  const seen = new Set<number>()
  const variants = list(slots).map(value => {
    const { spot, variantId, sourceVariantId, actorId, lowerFamily, seasons } = row(value)
    if (typeof spot !== 'number' || variantId !== farmSeasonalVariantFor(spot) || seen.has(spot) || !identity(actorId) ||
        typeof sourceVariantId !== 'string' || !/^GROUP-[1-5]VAR0[1-5]$/.test(farmReviewVariant(sourceVariantId) ?? '') ||
        (lowerFamily !== 'skirt' && lowerFamily !== 'shorts')) throw new Error('Invalid Farm seasonal lineup slot.')
    seen.add(spot)
    const entries = row(seasons)
    const references = Object.fromEntries(farmSeasons.map(season => [season, seasonalReference(entries[season], season, variantId)])) as Record<FarmSeason, SeasonalReference>
    return { spot, variantId, sourceVariantId, actorId, lowerFamily, seasons: references }
  }).sort((a, b) => a.spot - b.spot)
  if (variants.length !== 10 || variants.filter(variant => variant.lowerFamily === 'skirt').length !== 5 ||
      new Set(variants.map(variant => variant.actorId)).size !== 10) {
    throw new Error('Expected ten distinct Farm seasonal slots with five skirt and five shorts families.')
  }
  return { rankerRevision, review, variants }
}

export function loadFarmSeasonalLineup(root: string) {
  return parseFarmSeasonalLineup(jsonFile(normalSourceFile(root, farmSeasonalLineupPath)))
}

export function installedFarmSeasonalLineup(root: string) {
  return existsSync(join(root, farmSeasonalLineupPath)) ? loadFarmSeasonalLineup(root) : undefined
}

export type FarmSeasonalVariant = ReturnType<typeof loadFarmSeasonalLineup>['variants'][number]

export function farmSeasonalLowerGarment(variant: FarmSeasonalVariant, season: FarmSeason) {
  if (variant.lowerFamily === 'shorts') return season === 'winter' || season === 'fall' ? 'tapered trousers' : 'shorts'
  return season === 'winter' || season === 'fall' ? 'skirt over opaque tights' : 'skirt'
}

export function assertFarmSeasonalStudy(root: string, variant: FarmSeasonalVariant, season: FarmSeason) {
  const reference = variant.seasons[season]
  const study = row(jsonFile(normalSourceFile(root, reference.study)))
  const outfit = study.outfit === season ? study : list(study.outfits).map(row).find(item => item.outfit === season)
  const candidate = outfitPngPin(outfit?.candidate)
  if (study.actorId !== variant.actorId || farmReviewVariant(study.sourceVariantId) !== farmReviewVariant(variant.sourceVariantId) ||
      study.proposedVariantId !== variant.variantId || study.version !== reference.version ||
      candidate.path !== reference.image.path || candidate.sha256 !== reference.image.sha256 ||
      candidate.width !== reference.image.width || candidate.height !== reference.image.height) {
    throw new Error(`The ${variant.variantId} ${season} master study no longer matches the lineup.`)
  }
  if (reference.status === 'pinned') {
    const decision = row(outfit?.approval)
    if (!['approved-for-pinned-lineup', 'partially-approved-for-pinned-lineup'].some(status => status === study.status) || decision.status !== 'approved' ||
        decision.by !== 'owner' || decision.imageSha256 !== reference.image.sha256) {
      throw new Error(`The ${variant.variantId} ${season} master needs an exact owner approval.`)
    }
  } else if (outfit?.ownerApproved === true || (study.status !== 'awaiting-owner-review' && study.status !== 'partially-approved-for-pinned-lineup')) {
    throw new Error(`The ${variant.variantId} ${season} candidate has a different review status. Update the lineup.`)
  }
  return reference
}
