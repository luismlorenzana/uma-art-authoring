import { rosterPath } from './workspace-layout.mjs'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mediaFileAsync, type FranchiseBoardEntry, type FranchiseGalleryBoard, type Mounts } from './gallery-data.js'
import { realFileAsync } from './gallery-lib.js'
import { isOfficialTier } from './ranker-album-data.js'
import { assertFarmSeasonalStudy, installedFarmSeasonalLineup, isFarmSeason } from './farm-seasonal-lineup.js'
import { farmReviewBoard, farmOutfitCandidate } from './farm-outfit-references.js'

const row = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

async function normalJson(base: string, file: string) {
  const normal = await realFileAsync(base, file)
  try { return normal ? row(JSON.parse((await readFile(normal, 'utf8')).replace(/^\uFEFF/, ''))) : {} }
  catch { return {} }
}

async function plate(mounts: Mounts, source: unknown, sha256?: string) {
  const { mount = 'work', path } = row(source)
  if ((mount !== 'work' && mount !== 'art' && mount !== 'enemy') || typeof path !== 'string') return
  const parts = path.split('/')
  const farmRoster = parts[0] === 'farm-life' || (parts[0] === 'uma-farm' &&
    (parts[1] === 'roster' || (parts[1] === 'work' && parts[2] === 'outfit-reviews')))
  if (mount === 'art' ? parts[0] !== 'universes' || parts[1] !== 'farm-life' : !farmRoster) return
  const file = await mediaFileAsync(mounts[mount], parts)
  if (!file) return
  if (sha256) {
    try {
      if (createHash('sha256').update(await readFile(file)).digest('hex') !== sha256) return
    } catch { return }
  }
  return `/_gallery/media/${mount}/` + parts.map(encodeURIComponent).join('/')
}

function trialVariantId(value: unknown) {
  return typeof value === 'string' && /^(?:UMA|GEN|HSR|WUWA|ZZZ|GROUP-[1-5])?VAR\d{2,}$/.test(value) ? value : undefined
}

export interface OutfitTrial {
  actor: FranchiseBoardEntry
  pattern: FranchiseBoardEntry
  current: string
  currentIsSpring: boolean
  candidate: string
  alternates: { label: string; url: string }[]
  patternImage: string
  patternIsFit: boolean
  label?: string
  variantId?: string
  variantApproved: boolean
  sha256: string
  version: string
}

async function boardReviews(mounts: Mounts, outfit: string, board: FranchiseGalleryBoard, members: FranchiseBoardEntry[]) {
  const work = mounts.work
  const standard = join(work, 'uma-farm', 'work', 'outfit-reviews', outfit)
  const canonical = existsSync(standard)
  const root = canonical ? standard : rosterPath(work, 'farm-life', 'outfit-reviews', outfit)
  const reviewParts = canonical ? ['uma-farm', 'work', 'outfit-reviews'] : ['farm-life', 'outfit-reviews']
  const pointer = await normalJson(work, join(root, 'active-review.json'))
  if (pointer.schemaVersion !== 1) return
  const group = farmReviewBoard(board.id)
  const groupVersion = (entry: unknown) => {
    const versions = row(entry)
    return (group ? versions[group] ?? Object.entries(versions).find(([key]) => farmReviewBoard(key) === group)?.[1] : undefined)
      ?? versions[board.id]
  }
  const boardVersion = groupVersion(pointer.boardVersions) ?? pointer.version
  const tierVersions = row(pointer.tierBoardVersions)
  const versionFor = (member: FranchiseBoardEntry) => groupVersion(tierVersions[member.tier ?? '']) ?? boardVersion
  const versions = [...new Set(members.map(versionFor))].filter((version): version is string =>
    typeof version === 'string' && /^v\d+$/.test(version))
  const reviews = await Promise.all(versions.map(async version => {
    const study = await normalJson(work, join(root, version, 'candidate', 'manifest.json'))
    const trials = study.schemaVersion === 1 && study.outfit === outfit && Array.isArray(study.trials) ? study.trials : []
    const records = new Map(trials.map(row).filter(item => item.board === board.id || (group && farmReviewBoard(item.board) === group)).map(item => [item.actorId, item]))
    const candidateDir = [...reviewParts, outfit, version, 'candidate'].join('/')
    return [version, { version, records, candidateDir }] as const
  }))
  const byVersion = new Map(reviews)
  return (member: FranchiseBoardEntry) => {
    const version = versionFor(member)
    return typeof version === 'string' ? byVersion.get(version) : undefined
  }
}

const candidatePath = (dir: string, pin: NonNullable<ReturnType<typeof farmOutfitCandidate>>) =>
  'path' in pin ? pin.path : dir + '/' + pin.image

function candidatePlate(mounts: Mounts, dir: string, pin: NonNullable<ReturnType<typeof farmOutfitCandidate>>) {
  return plate(mounts, { path: candidatePath(dir, pin) }, pin.sha256)
}

type GalleryOutfitCandidate = { url: string; approved: boolean; variantId?: string; master?: boolean }

export async function galleryFarmSeasonalMasters(mounts: Mounts, outfit: string, board: FranchiseGalleryBoard, members: FranchiseBoardEntry[]) {
  const results = new Map<string, GalleryOutfitCandidate>()
  if (!isFarmSeason(outfit) || (board.id !== 'group-1' && board.id !== 'uma')) return results
  const lineup = installedFarmSeasonalLineup(mounts.work)
  if (!lineup) return results
  await Promise.all(members.map(async member => {
    if (member.tier !== 'T1' || !member.identity || member.spot === undefined) return
    const variant = lineup.variants[member.spot - 1]
    if (variant?.actorId !== member.identity) return
    const reference = assertFarmSeasonalStudy(mounts.work, variant, outfit)
    const url = await plate(mounts, reference.image, reference.image.sha256)
    if (url) results.set(member.identity, { url, approved: reference.status === 'pinned', variantId: variant.variantId, master: true })
  }))
  return results
}

/** Resolve the displayed candidate without requiring companion images from the full comparison. */
export async function galleryOutfitCandidates(mounts: Mounts, outfit: string, board: FranchiseGalleryBoard, members: FranchiseBoardEntry[]) {
  const results = await galleryFarmSeasonalMasters(mounts, outfit, board, members)
  const reviewFor = await boardReviews(mounts, outfit, board, members)
  if (!reviewFor) return results
  await Promise.all(members.map(async member => {
    const { identity } = member
    const review = reviewFor(member)
    if (!identity || !review || results.has(identity)) return
    const item = review.records.get(identity)
    if (!item) return
    const pin = farmOutfitCandidate(item.candidate)
    if (!pin) return
    const url = await candidatePlate(mounts, review.candidateDir, pin)
    if (url) results.set(identity, { url, approved: item.variantStatus === 'approved', variantId: trialVariantId(item.variantId) })
  }))
  return results
}

export async function galleryOutfitTrials(mounts: Mounts, outfit: string, boards: FranchiseGalleryBoard[], board: FranchiseGalleryBoard) {
  const results = new Map<string, OutfitTrial>()
  const members = board.members.filter(actor => isOfficialTier(actor.tier))
  const reviewFor = await boardReviews(mounts, outfit, board, members)
  if (!reviewFor) return results
  const selected = await Promise.all(members.map(async actor => {
    const review = reviewFor(actor)
    if (!review) return
    const { version, records, candidateDir } = review
    const item = records.get(actor.identity)
    if (!item || !actor.identity) return
    const patternBoard = farmReviewBoard(item.patternBoard)
    const pattern = boards.find(group => group.id === item.patternBoard || (patternBoard && farmReviewBoard(group.id) === patternBoard))
      ?.members.find(donor => donor.identity === item.patternActorId)
    const pin = farmOutfitCandidate(item.candidate)
    if (!pattern || !pin) return
    const { sha256 } = pin
    const alternateRecords = Array.isArray(item.alternates) ? item.alternates.map(row) : []
    const [current, candidate, patternImage, alternates] = await Promise.all([
      plate(mounts, item.current),
      candidatePlate(mounts, candidateDir, pin),
      plate(mounts, item.pattern),
      Promise.all(alternateRecords.map(async alternate => {
        const alternatePin = farmOutfitCandidate(alternate.candidate)
        const label = typeof alternate.label === 'string' ? alternate.label.trim() : ''
        if (!alternatePin || !label || candidatePath(review.candidateDir, alternatePin) === candidatePath(review.candidateDir, pin)) return
        const url = await candidatePlate(mounts, candidateDir, alternatePin)
        if (url) return { label, url }
      })),
    ])

    if (!current || !candidate || !patternImage) return
    const label = typeof item.label === 'string' ? item.label : undefined
    const variantId = trialVariantId(item.variantId)
    const variantApproved = item.variantStatus === 'approved'
    return { id: actor.identity, trial: {
      actor, pattern, current, currentIsSpring: item.currentOutfit === 'spring', candidate, patternImage,
      alternates: alternates.filter(alternate => alternate !== undefined),
      patternIsFit: item.patternRole === 'fit',
      label, variantId, variantApproved, sha256, version,
    } }
  }))
  for (const entry of selected) if (entry) results.set(entry.id, entry.trial)
  return results
}
