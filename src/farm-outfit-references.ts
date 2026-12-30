import { localAlbums, readRevision } from './album-registry.js'
import { publishedMedia } from './gallery-published-media.js'
import { readFile } from 'node:fs/promises'
import { library, mediaFileAsync, universes, type FranchiseBoardEntry, type Mounts } from './gallery-data.js'
import { pngSize } from './lib.js'
import { franchiseBoardIds } from './franchise-tiers.js'
import { digest, hash, normalSourceFile, row } from './private-art.js'

export function farmReviewBoard(value: unknown): string | undefined {
  if (typeof value !== 'string') return
  if (/^group-[1-5]$/.test(value)) return value
  const index = franchiseBoardIds.findIndex(board => board === value)
  if (index !== -1) return 'group-' + (index + 1)
}

export function farmReviewVariant(value: unknown): string | undefined {
  if (typeof value !== 'string') return
  const match = /^([A-Z0-9-]+)(VAR[0-9]+)$/.exec(value)
  const board = farmReviewBoard(match?.[1]?.toLowerCase())
  return board && match?.[2] ? board.toUpperCase() + match[2] : value
}

export function farmOutfitVariantFor(board: string, spot: number) {
  return `${board.toUpperCase()}VAR0${(spot - 1) % 5 + 1}`
}

export function outfitPngPin(value: unknown) {
  const { path, sha256, width, height } = row(value)
  if (typeof path !== 'string' || !/^uma-farm\/(?:roster\/|work\/outfit-reviews\/)(?:[\w-]+\/)+[\w-]+\.png$/.test(path) || !hash(sha256) ||
      typeof width !== 'number' || !Number.isSafeInteger(width) || width < 1 ||
      typeof height !== 'number' || !Number.isSafeInteger(height) || height < 1) {
    throw new Error('Invalid Farm outfit PNG reference.')
  }
  return { path, sha256, width, height }
}

type OutfitPngPin = ReturnType<typeof outfitPngPin>

type FarmOutfitCandidate = { sha256: string } & ({ image: string } | { path: string })

export function farmOutfitCandidate(source: unknown): FarmOutfitCandidate | undefined {
  const { image, path, sha256 } = row(source)
  if (!hash(sha256)) return
  if (typeof path === 'string' &&
      /^uma-farm\/roster\/(?:actors\/soul-[a-f0-9-]{36}|approved\/soul-[a-f0-9-]{36})\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.png$/.test(path)) {
    return { path, sha256 }
  }
  if (typeof image === 'string' && /^[a-z0-9-]+\.png$/.test(image)) return { image, sha256 }
}

export function assertApprovedOutfitTrial(trial: Record<string, unknown>, pattern: OutfitPngPin, fit: OutfitPngPin, label: string) {
  const approval = row(trial.approval)
  const candidate = row(trial.candidate)
  const matchesPattern = candidate.path === pattern.path || candidate.image === pattern.path.split('/').at(-1)
  if (trial.variantStatus !== 'approved' || approval.status !== 'approved' || approval.by !== 'owner' ||
      approval.imageSha256 !== pattern.sha256 || candidate.sha256 !== pattern.sha256 ||
      candidate.width !== pattern.width || candidate.height !== pattern.height || !matchesPattern) {
    throw new Error(`The pinned ${label} review approval has changed.`)
  }
  const generation = row(trial.generation)
  const fitPins = [generation.references, generation.designReferences].flatMap(value => Array.isArray(value) ? value.map(row) : [])
  if (!fitPins.some(pin => pin.role === 'shared-figure-fit' && pin.sha256 === fit.sha256 && pin.path === fit.path)) {
    throw new Error(`The shared fit differs from the approved ${label} study.`)
  }
}

export async function inspectOutfitPng(file: string, label: string, expectedSha?: string) {
  const bytes = await readFile(file)
  const size = pngSize(bytes)
  const sha256 = digest(bytes)
  if (!size || (expectedSha && sha256 !== expectedSha)) throw new Error(`${label} PNG or SHA-256 changed.`)
  return { file, ...size, sha256 }
}

export async function verifyOutfitPng(work: string, pin: OutfitPngPin, label: string) {
  const png = await inspectOutfitPng(normalSourceFile(work, pin.path), label, pin.sha256)
  if (png.width !== pin.width || png.height !== pin.height) throw new Error(`${label} dimensions changed.`)
  return { ...pin, ...png }
}

export async function approvedFarmWardrobePng(mounts: Mounts, content: string, actor: FranchiseBoardEntry, outfit: string) {
  const farm = universes.find(universe => universe.slug === 'farm-life')!
  const type = actor.album === 'franchise' ? 'characters' : actor.album
  const look = await library(mounts, farm, type).wardrobeLook(actor, outfit)
  if (!look?.wardrobeSelection || (look.status !== 'Approved' && look.status !== 'Published')) return
  const [, , , mount, ...parts] = look.url.split('/').map(decodeURIComponent)
  const canonical = look.url.startsWith('/_gallery/album/') && localAlbums(mounts.art)?.keys.get(look.url.slice('/_gallery/album/'.length))
  const media = canonical ? await readRevision(mounts.work, canonical) : look.publishedBase
    ? await publishedMedia(mounts, look.publishedBase.path)
    : mount === 'work' ? await mediaFileAsync(mounts.work, parts) : null
  if (!media) return
  const selection = look.wardrobeSelection
  const png = await inspectOutfitPng(normalSourceFile(content, media), `${actor.identity} ${outfit}`, selection.sha256)
  return { ...png, ...selection, sha256: png.sha256, url: look.url, publishedSha256: look.publishedBase?.sha256 }
}

/** An exact published plate is sufficient for scene intake. Local study receipts remain historical evidence. */
export function selectedFarmBase(base: { sha256: string; approvedSha256: string; publishedSha256?: string }) {
  return (base.publishedSha256 ?? base.approvedSha256) === base.sha256
}
