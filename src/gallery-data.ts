import { existsSync } from 'node:fs'
import { rosterPath, workspaceFileParts } from './workspace-layout.mjs'
import { farmBaseArtSlot, farmPajamaOutfit, farmTransformationBases, retiredFarmAlbumArt, retiredFarmAlbumOutfit } from './farm-base-art.mjs'
import { retiredFarmGalleryArt, retiredPajamaOutfit } from './farm-night-art.mjs'
import { retiredCyberpunkBaseArt, retiredCyberpunkOutfit } from './base-art-groups.mjs'
import { readFile } from 'node:fs/promises'
import { artRoleOf } from './art-layout.js'
import { franchiseBoardIds, franchiseTierBoards } from './franchise-tiers.js'
import { readdirSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { encode, keyOf, pngSize, write } from './lib.js'
import { categoryFolder, artCategories, isArtCategory, type ArtCategory } from './art-categories.js'
import { roleCastFolder } from './workspace-layout.mjs'
import { unifiedBosses } from './bosses-layout.mjs'
import { contained, realFile, realFileAsync } from './gallery-lib.js'
import { galleryDocument } from './gallery-documents.js'
import { localReference } from './original-references.js'
import { digest, hash, normalSourceFile } from './private-art.js'
import { approvedFarmTranslationBase } from './farm-sections.js'

import { questLinks, type QuestLink } from './quest-authoring.js'
import { actorAlbumFolder, albumIndexPath, normalizeAlbumIndex, isOfficialTier, isLieutenantAlbum, isFranchiseAlbumTier, isSafeAlbumFolder, lieutenantAlbums, lieutenantRoutes, questCharacterFolder, rankedAlbums, safeAlbumId, type FranchiseAlbumKind, type RankedLink } from './ranker-album-data.js'

export const universes = [
  { slug: 'high-fantasy', title: 'Uma Quest', accent: 'quest' },
  { slug: 'farm-life', title: 'Uma Farm', accent: 'farm' },
  { slug: 'cyberpunk', title: 'Uma Cyberpunk', accent: 'cyberpunk' },
] as const

export const artTypes = {
  characters: { singular: 'Character', label: 'Characters', folder: ['characters'] },
  bosses: { singular: 'Boss', label: 'Bosses', folder: ['enemies'] },
  lieutenants: { singular: 'Lieutenant', label: 'Lieutenants', folder: ['enemies', 'lieutenants'] },
  elves: { ...lieutenantAlbums.elves, folder: ['enemies', 'lieutenants'] },
  tieflings: { ...lieutenantAlbums.tieflings, folder: ['enemies', 'lieutenants'] },
  aasimar: { ...lieutenantAlbums.aasimar, folder: ['enemies', 'lieutenants'] },
  'character-sprites': { singular: 'Character', label: artCategories['character-sprites'].label, folder: ['categories', 'character-sprites'] },
  'combat-sprites': { singular: 'Character', label: artCategories['combat-sprites'].label, folder: ['categories', 'combat-sprites'] },
} as const

export type Universe = typeof universes[number]
export type ArtType = keyof typeof artTypes
export function roleAlbumFolders(universe: Universe, type: ArtType, root?: string) {
  const folder = artTypes[type].folder
  return folder[0] === 'enemies' ? [roleCastFolder(universe.slug, root), ...folder.slice(1)] : folder
}
export function artTypePresentation(mounts: Mounts, universe: Universe, type: ArtType) {
  const normalized = artRoleOf(type)
  if (normalized) {
    const rankerLabel = universe.slug === 'farm-life' ? str(row(normalizeAlbumIndex(doc(albumIndexPath(rosterPath(mounts.work, universe.slug)))).labels)[type]) : ''
    const label = rankerLabel || normalized.label
    return { label, singular: label }
  }

  if (universe.slug === 'farm-life' && type === 'bosses') return { label: 'Human Umas', singular: 'Human Uma' }
  if (universe.slug === 'high-fantasy') {
    if (type === 'characters') return { label: 'Umas', singular: 'Uma' }
    if (type === 'bosses') return { label: 'Humans', singular: 'Human' }
    if (type === 'lieutenants' && !Array.isArray(rankedIndex(rosterPath(mounts.work, universe.slug)).elves)) {
      return { label: 'Elves', singular: 'Elf' }
    }
  }
  return artTypes[type]
}
export type Mounts = Record<'work' | 'art' | 'enemy', string> & { profiles?: string; rankerEnemies?: string; rankerMaster?: string; rankerPlan?: string; farmSpring?: string }
type Row = Record<string, unknown>

export interface Entry {
  id: string
  identity?: string
  name: string
  key: string
  folder: string
  offDutyFolder?: string
  referenceFolder?: string
  tier: string
  tierLabel?: string
  spot?: number
  opponent?: string
  relationships?: (QuestLink | RankedLink)[]
  rankerReference?: string
  franchiseReference?: { art: string; face: string; release: string }
}

export interface Work {
  label: string
  url: string
  status: 'Approved' | 'In progress' | 'Published'
  baseline?: true
  baseArtNumber?: number
  outfit?: string
  baseArtGroup?: 'date' | 'combat'
  group?: 'Shared' | 'Combat' | 'Off duty'
  alternatives?: Pick<Work, 'url' | 'status'>[]
  frame?: { width: number; height: number; scale: number; x: number; y: number }
  wardrobeSelection?: {
    assetId: string
    sha256: string
    approvedSha256: string
    variantId: string
    fitSha256: string
  }
}

interface Location { mount: keyof Mounts; dir: string }

export interface PortraitState {
  label: string
  image?: string
  base?: string
  face?: string
  at?: { x: number; y: number }
  sourceOver?: boolean
}

export interface Portrait {
  label: string
  base: string
  states: PortraitState[]
}

const imageFile = /\.(?:png|webp|jpe?g|avif)$/i
const slug = /^[a-z0-9][a-z0-9-]*$/
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map(row) : []
const str = (value: unknown) => typeof value === 'string' ? value : ''
const title = (value: string) => value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

const questBaseArtNames = new Map([
  ['spring', 'Spring'],
  ['summer', 'Summer'],
  ['fall', 'Fall'],
  ['winter', 'Winter'],
  ['sleepwear', 'Pajamas'],
  ['work-outfit', 'Mining Work'],
  ['night-ball', 'Night Ball'],
  ['knight-armor', 'Knight Armor'],
  ['knight-armor-arcane-wings', 'Knight Awakened'],
])

const cyberpunkNumberedBaseArtNames = new Map([
  [1, 'Spring'],
  [4, 'Pajamas'],
  [7, 'Summer'],
  [8, 'Fall'],
  [9, 'Winter'],
  [12, 'Armored Awakened'],
])

function doc(path: string): Row {
  try { return row(galleryDocument(path)) }
  catch { return {} }
}

function children(path: string) {
  try { return readdirSync(path, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })) }
  catch { return [] }
}

function mediaTarget(base: string, parts: string[]): string | null {
  if (!parts.length || parts.some((part) => !part || part.startsWith('.') || /[/\\:\0]/.test(part))) return null
  const allowed = workspaceFileParts(base, parts)
  if (!allowed) return null
  const target = resolve(base, ...allowed)
  return imageFile.test(target) ? target : null
}

/** Resolve both the spelling and the real file before serving it. */
export function mediaFile(base: string, parts: string[]): string | null {
  const target = mediaTarget(base, parts)
  return target ? realFile(base, target) : null
}

export async function mediaFileAsync(base: string, parts: string[]): Promise<string | null> {
  const target = mediaTarget(base, parts)
  return target ? realFileAsync(base, target) : null
}

function image(mounts: Mounts, location: Location, file: unknown, verify = true) {
  if (typeof file !== 'string' || !file || isAbsolute(file) || file.includes(':')) return ''
  const root = mounts[location.mount]
  if (!root) return ''
  const parts = relative(root, resolve(location.dir, file)).split(sep)
  const target = mediaTarget(root, parts)
  return target && (!verify || realFile(root, target)) ? `/_gallery/media/${location.mount}/${parts.map(encodeURIComponent).join('/')}` : ''
}

function scanCast(cast: string): Entry[] {
  return children(cast).filter((tier) => tier.isDirectory() && /^tier-\d+$/.test(tier.name)).flatMap((tier) =>
    children(join(cast, tier.name)).filter((group) => group.isDirectory() && slug.test(group.name)).flatMap((group) =>
      children(join(cast, tier.name, group.name)).filter((member) => member.isDirectory() && slug.test(member.name)).flatMap((member) => {
        const folder = join(cast, tier.name, group.name, member.name)
        const info = doc(join(folder, 'character.json'))
        const id = str(info.id), name = str(info.name)
        return slug.test(id) && name ? [{ id, name, key: member.name, folder, tier: 'T' + tier.name.slice(5), opponent: str(row(info.uma).name) }] : []
      })))
}

function castEntries(cast: string): Entry[] {
  const index = doc(join(cast, 'roster.json'))
  if (index.kind === 'enemy-cast-roster' && index.schemaVersion === 1 && Array.isArray(index.characters)) {
    const indexed = rows(index.characters).flatMap(record => {
      const path = /^(tier-(\d+))\/([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/.exec(str(record.folder))
      const id = str(record.id), name = str(record.name)
      return path && slug.test(id) && name
        ? [{ id, name, key: path[4]!, folder: join(cast, path[0]), tier: 'T' + path[2], opponent: str(record.opponent) }] : []
    })
    if (indexed.length === index.characters.length) return indexed
  }
  return scanCast(cast)
}

export function writeEnemyRoster(cast: string, dryRun = false) {
  const characters = scanCast(cast).map(({ id, name, folder, opponent }) =>
    ({ id, name, folder: relative(cast, folder).split(sep).join('/'), opponent }))
  if (!dryRun && characters.length) {
    write(join(cast, 'roster.json'), encode({ schemaVersion: 1, kind: 'enemy-cast-roster', characters }))
  }
  return characters.length
}

export function categoryEntry(mounts: Mounts, universe: Universe, type: ArtType, entry: Entry, category: ArtCategory): Entry {
  const root = rosterPath(mounts.work, universe.slug)
  if (universe.slug === 'high-fantasy' && category === 'character-sprites' && entry.identity &&
      (entry.folder === join(root, questCharacterFolder(entry.identity)) || entry.folder === join(root, actorAlbumFolder(entry.identity)))) {
    return { ...entry, referenceFolder: entry.folder, folder: join(entry.folder, 'character-sprites') }
  }
  if (entry.identity && entry.folder === join(root, actorAlbumFolder(entry.identity)) && category !== 'duo-splash') {
    const folder = join(entry.folder, categoryFolder(category))
    return { ...entry, referenceFolder: entry.folder, folder,
      ...(type === 'bosses' && universe.slug === 'cyberpunk' ? { offDutyFolder: join(folder, 'off-duty') } : {}) }
  }
  const role = type === 'characters' ? [] : roleAlbumFolders(universe, type, root)
  const folder = join(root, ...role, categoryFolder(category), 'characters', entry.id)
  const guestCast = join(root, roleCastFolder(universe.slug, root))
  const offDutyFolder = type === 'bosses' && universe.slug === 'cyberpunk'
    ? unifiedBosses(guestCast) ? join(folder, 'off-duty') : join(guestCast, 'casual', categoryFolder(category), 'characters', entry.id)
    : undefined
  return { ...entry, referenceFolder: entry.referenceFolder ?? entry.folder, folder, offDutyFolder }
}

export function originalAuthoringReferences(mounts: Mounts, universe: Universe, entry: Entry) {
  const root = rosterPath(mounts.work, universe.slug)
  const folder = entry.referenceFolder ?? entry.folder
  const refs = rows(doc(join(folder, 'character.json')).references)
  const labels = { art: 'Original full-body reference', face: 'Original profile portrait' } as const
  return (['art', 'face'] as const).flatMap(kind => {
    const ref = refs.find(ref => ref.kind === kind && localReference(root, folder, ref))
    const pinned = entry.franchiseReference
    const url = image(mounts, { mount: 'work', dir: folder }, ref?.file) ||
      (pinned ? franchiseReference(mounts, pinned[kind], pinned.release) : '')
    return url ? [{ kind, label: labels[kind], url }] : []
  })
}

export function usesFarmSpringBase(mounts: Mounts, universe: Universe) {
  if (universe.slug === 'farm-life') return false
  const status = doc(join(rosterPath(mounts.work, universe.slug), 'farm-spring-start.json'))
  return status.kind === 'farm-spring-reference-roster' && status.schemaVersion === 1
}

export function farmSpringBaseReference(mounts: Mounts, entry: Entry, verify = true) {
  const card = doc(join(entry.referenceFolder ?? entry.folder, 'character.json'))
  if (card.id !== (entry.identity ?? entry.id)) return
  const pin = row(card.farmSpringReference)
  const file = str(pin.file)
  if (pin.source !== 'uma-farm' || pin.actorId !== card.id || pin.usage !== 'reference-only' || !hash(pin.sha256) ||
      !Number.isSafeInteger(pin.width) || Number(pin.width) < 1 ||
      !Number.isSafeInteger(pin.height) || Number(pin.height) < 1) return
  const parts = file.split('/')
  if (!parts.every(part => /^[a-z0-9][a-z0-9._-]*$/i.test(part)) || !/\.png$/i.test(file)) return
  const target = pin.storage === 'farm-roster' ? { mount: 'work' as const, dir: rosterPath(mounts.work, 'farm-life') }
    : pin.storage === 'shared-cache' && file === String(pin.sha256) + '.png' && mounts.farmSpring
      ? { mount: 'farmSpring' as const, dir: mounts.farmSpring } : undefined
  if (!target) return
  const url = image(mounts, target, file, verify)
  return url ? { label: 'Approved Uma Farm Spring base', url } : undefined
}

/** The comparison plates are specifically pinned to the same Quest actor. */
export function questReferencePins(mounts: Mounts, entry: Entry): { label: string; url: string }[] {
  const file = realFile(mounts.work, join(entry.folder, 'base-references.json'))
  if (!file) return []
  const pins = doc(file)
  if (pins.kind !== 'quest-base-references' || pins.schemaVersion !== 1 || pins.actorId !== (entry.identity ?? entry.id)) return []
  return [
    ['farmSpring', 'uma-farm', 'Approved Uma Farm Spring'],
    ['cyberpunkOutdoors', 'uma-cyberpunk', 'Approved Uma Cyberpunk Outdoors'],
  ].flatMap(([key, world, label]) => {
    const pin = row(pins[key!]), path = str(pin.path)
    const parts = path.split('/')
    if (parts[0] !== world || parts[1] !== 'roster' || !/\.png$/i.test(path) || !hash(pin.sha256)) return []
    const source = mediaFile(mounts.work, parts)
    if (!source) return []
    try {
      const bytes = readFileSync(source), size = pngSize(bytes)
      if (!size || size.width !== pin.width || size.height !== pin.height || digest(bytes) !== pin.sha256) return []
      return [{ label: label!, url: '/_gallery/media/work/' + parts.map(encodeURIComponent).join('/') }]
    } catch { return [] }
  })
}

/** Link the same actor's current, owner-approved Farm Spring plate in place. */
export function questFarmSpringReference(mounts: Mounts, entry: Entry) {
  const identity = entry.identity ?? entry.id
  const farm = universes.find(universe => universe.slug === 'farm-life')!
  const root = rosterPath(mounts.work, farm.slug)
  const member = franchiseGalleryBoards(mounts, farm, true).flatMap(board => board.members).find(member => member.identity === identity)
    ?? (['characters', 'bosses', 'lieutenants'] as const).flatMap(type => rankedEntries(root, type) ?? [])
      .find(member => member.identity === identity)
  if (!member) return

  const normalDoc = (file: string) => {
    try { return doc(normalSourceFile(root, file)) }
    catch { return {} }
  }
  if (normalDoc(join(member.folder, 'character.json')).id !== identity) return

  const isApprovedSpring = (asset: Row) => {
    const approval = row(asset.approval)
    return str(asset.outfit).toLowerCase() === 'spring' &&
      (asset.unitId === undefined ? match(asset, member) : asset.unitId === identity) &&
      approval.status === 'approved' && approval.by === 'owner'
  }
  const version = str(normalDoc(join(member.folder, 'active-study.json')).activeVersion)
  const selected = /^v\d+$/.test(version) ? join(member.folder, version) : undefined
  const approved = join(root, 'approved')
  const candidates = selected ? [{ dir: selected, field: 'fullBodyAssets' }] : []
  if (('album' in member && member.album === 'characters') || relative(root, member.folder).split(sep)[0] === 'characters') candidates.push({ dir: approved, field: 'assets' })
  for (const { dir, field } of candidates) {
    const looks = rows(normalDoc(join(dir, 'manifest.json'))[field]).filter(isApprovedSpring)
    if (!looks.length) continue
    if (looks.length !== 1) return
    const { image: file, sha256, width, height, approval } = looks[0]!
    const pin = row(approval).sha256
    if (!hash(sha256) || (pin !== undefined && pin !== sha256) || typeof file !== 'string' ||
        isAbsolute(file) || file.includes(':') || !/\.png$/i.test(file)) return
    try {
      const bytes = readFileSync(normalSourceFile(root, resolve(dir, file)))
      const size = pngSize(bytes)
      if (!size || size.width !== width || size.height !== height || digest(bytes) !== sha256) return
      const url = image(mounts, { mount: 'work', dir }, file)
      if (url) return { label: 'Approved Uma Farm Spring base', url }
    } catch { return }
  }
}

export function farmTranslationBaseline(mounts: Mounts, entry: Entry) {
  try {
    const base = approvedFarmTranslationBase(entry.folder, entry.id)
    return base && image(mounts, { mount: 'work', dir: entry.folder }, relative(entry.folder, base.file))
  } catch { return undefined }
}

/** Parent references are kept separate from authored expression/splash/sprite outputs. */
export function albumInputReferences(mounts: Mounts, folder: string): Work[] {
  const inputs = doc(join(folder, 'inputs.json'))
  if (inputs.kind !== 'quest-album-inputs' || inputs.schemaVersion !== 1 || inputs.status !== 'approved-quest-base-ready') return []
  return rows(inputs.bases).flatMap(base => {
    const url = image(mounts, { mount: 'work', dir: folder }, base.image)
    return url ? [{ label: title(str(base.outfit) || str(base.id)), url, status: 'Approved' as const }] : []
  })
}

function rankedIndex(root: string) {
  const index = normalizeAlbumIndex(doc(albumIndexPath(root)))
  return index.kind === 'ranker-albums' && index.schemaVersion === 1 ? row(index.albums) : {}
}

function rankedEntries(root: string, type: ArtType, indexRoot = root, quest = false, roleFolder = 'enemies'): Entry[] | undefined {
  if (type !== 'characters' && type !== 'bosses' && type !== 'lieutenants' && !isLieutenantAlbum(type)) return undefined
  const index = normalizeAlbumIndex(doc(albumIndexPath(indexRoot)))
  const album = index.kind === 'ranker-albums' && index.schemaVersion === 1 ? row(index.albums)[type] : undefined
  const tierLabels = row(index.tierLabels)
  if (!Array.isArray(album)) return undefined
  return rows(album).flatMap(record => albumEntry(root, type, record, tierLabels, quest, roleFolder) ?? [])
}

function albumEntry(root: string, type: FranchiseAlbumKind, record: Row, tierLabels: Row, quest = false, roleFolder = 'enemies'): Entry | undefined {
  const { folder, key, identity, name, tier } = record
  if (!isSafeAlbumFolder(folder, type, identity, roleFolder) || !safeAlbumId(key) || !safeAlbumId(identity) ||
      typeof name !== 'string' || typeof tier !== 'string') return
  const relationships = rows(record.links).flatMap<RankedLink>(link => {
    const type = str(link.type)
    return (type === 'characters' || type === 'bosses' || isLieutenantAlbum(type)) &&
      safeAlbumId(link.id) && typeof link.name === 'string' && typeof link.label === 'string'
      ? [{ type, id: link.id, name: link.name, label: link.label }] : []
  })
  const reference = row(record.franchiseReference)
  const franchiseReference = typeof reference.art === 'string' && typeof reference.face === 'string' && typeof reference.release === 'string'
    ? { art: reference.art, face: reference.face, release: reference.release } : undefined
  return { id: type === 'characters' ? key : identity, identity, key, name, folder: join(root, str(folder)), tier, franchiseReference,
    tierLabel: str(tierLabels[tier]) || undefined, spot: typeof record.spot === 'number' ? record.spot : undefined,
    opponent: str(record.opponent), relationships, rankerReference: str(record.rankerReference) }
}

export interface FranchiseBoardEntry extends Entry { album: FranchiseAlbumKind }
export interface FranchiseGalleryBoard { id: string; label: string; revision: number; canonical?: true; members: FranchiseBoardEntry[] }

export function franchiseGalleryBoards(mounts: Mounts, universe: Universe, includeAllDlc = false): FranchiseGalleryBoard[] {
  const root = rosterPath(mounts.work, universe.slug), index = normalizeAlbumIndex(doc(albumIndexPath(root)))
  const revision = Number(index.franchiseRevision ?? index.revision) || 0
  const questLayout = universe.slug === 'high-fantasy' && index.questLayout === 'franchise-cast'
  const visibleTier = (tier: string, label?: string) => index.actorLayout === 'stable-id' ? (includeAllDlc || isOfficialTier(tier)) : isFranchiseAlbumTier(tier) ||
    ((questLayout || includeAllDlc) && /^T(?:[1-9]|10)$/.test(tier) && /^DLC [1-5]$/.test(label ?? ''))
  const saved = rows(index.franchiseBoards).flatMap(board => {
    if (!safeAlbumId(board.id) || !str(board.label)) return []
    const tierLabels = { ...row(index.tierLabels), ...row(board.tierLabels) }
    const members = rows(board.members).flatMap<FranchiseBoardEntry>(record => {
      const type = record.album
      if (type !== 'franchise' && type !== 'lieutenants' && !rankedAlbums.some(role => role === type)) return []
      const album = type as FranchiseAlbumKind
      const entry = albumEntry(root, album, record, tierLabels, universe.slug === 'high-fantasy', roleCastFolder(universe.slug, root))
      return entry ? [{ ...entry, album }] : []
    })
    return [{ id: board.id, label: str(board.label), revision, members }]
  })
  if (index.actorLayout === 'stable-id') {
    const visible = saved.map(board => ({ ...board, canonical: true as const, members: board.members.filter(member => visibleTier(member.tier, member.tierLabel)) }))
    const official = visible.flatMap(board => board.members.filter(member => isOfficialTier(member.tier)))
    if (official.length !== 200 || new Set(official.map(member => member.identity)).size !== 200 ||
        visible.length !== franchiseBoardIds.length || visible.some(board =>
          ['T1', 'T2', 'T3', 'T4'].some(tier => {
            const group = board.members.filter(actor => actor.tier === tier)
            return group.length !== 10 || new Set(group.map(actor => actor.spot)).size !== 10 ||
              group.some(actor => !actor.spot || actor.spot < 1 || actor.spot > 10)
          }))) throw new Error('Install the complete 200-character Ranker roster.')
    return visible
  }
  const plan = mounts.rankerPlan ? doc(mounts.rankerPlan) : {}
  const { release, boards } = franchiseTierBoards(plan)
  const rankerRevision = row(plan.rankerCanon).revision
  const savedComplete = new Set(saved.map(board => board.id)).size === franchiseBoardIds.length
  if (new Set(boards.map(board => board.id)).size !== franchiseBoardIds.length ||
      (savedComplete && typeof rankerRevision === 'number' && revision >= rankerRevision)) {
    return saved.map(board => ({ ...board, members: board.members.filter(member => visibleTier(member.tier, member.tierLabel)) }))
  }

  const installed = new Map<string, FranchiseBoardEntry>()
  for (const board of saved) for (const member of board.members) {
    if (member.identity) installed.set(member.identity, member)
  }
  for (const album of [...rankedAlbums, 'lieutenants'] as const) for (const member of rawEntries(mounts, universe, album)) {
    if (member.identity && (album !== 'lieutenants' || !installed.has(member.identity))) {
      installed.set(member.identity, { ...member, album })
    }
  }
  return franchiseBoardIds.flatMap(id => {
    const board = boards.find(candidate => candidate.id === id)
    if (!board) return []
    const members = board.tiers.filter(tier => visibleTier(tier.tier, tier.label)).flatMap(tier => tier.picks.map(pick => {
      const old = installed.get(pick.identity)
      const member: FranchiseBoardEntry = old ?? {
        id: pick.identity, identity: pick.identity, key: pick.identity, name: pick.name, tier: tier.tier,
        folder: join(root, index.actorLayout === 'stable-id' ? actorAlbumFolder(pick.identity) : questCharacterFolder(pick.identity)), album: 'franchise',
      }
      return { ...member, tier: tier.tier, tierLabel: tier.label, spot: pick.spot,
        franchiseReference: { art: pick.art, face: pick.face, release } }
    }))
    return [{ id, label: board.label, revision: typeof rankerRevision === 'number' ? rankerRevision : revision, members }]
  })
}

export function castAlbumEntries(mounts: Mounts, universe: Universe, type: ArtType) {
  const root = rosterPath(mounts.work, universe.slug)
  const indexRoot = universe.slug === 'farm-life' && type === 'bosses' && !existsSync(join(root, 'ranker', 'character-index.json')) ? join(root, 'enemies') : root
  return rankedEntries(root, type, indexRoot, universe.slug === 'high-fantasy', roleCastFolder(universe.slug, root)) ?? []
}

export function franchiseReference(mounts: Mounts, file: string, release: string) {
  if (file.startsWith('assets/enemies/') && mounts.rankerEnemies) {
    return image(mounts, { mount: 'rankerEnemies', dir: mounts.rankerEnemies }, file.slice('assets/enemies/'.length), false)
  }
  if (/^art\/outfit-(?:faces|busts|renders)\//.test(file)) {
    if (mounts.rankerMaster && /^[a-f0-9]{12}$/.test(release)) {
      const cached = image(mounts, { mount: 'rankerMaster', dir: join(mounts.rankerMaster, release) }, file)
      if (cached) return cached
    }
    if (mounts.profiles) return image(mounts, { mount: 'profiles', dir: mounts.profiles }, file)
  }
  return ''
}

export function entries(mounts: Mounts, universe: Universe, type: ArtType, category?: ArtCategory): Entry[] {
  let result = rawEntries(mounts, universe, type, category)
  if (!category && type === 'characters' && universe.slug !== 'farm-life' && mounts.rankerPlan) {
    const uma = franchiseTierBoards(doc(mounts.rankerPlan)).boards.find(board => board.id === 'uma')
    if (uma) {
      const cast = new Map(result.map(entry => [entry.identity, entry]))
      const ranked = uma.tiers.flatMap(tier => tier.picks.flatMap(pick => {
        const entry = cast.get(pick.identity)
        if (!entry) return []
        cast.delete(pick.identity)
        return [{ ...entry, tier: tier.tier, tierLabel: tier.label, spot: pick.spot }]
      }))
      if (ranked.length) result = [...ranked, ...result.filter(entry => cast.has(entry.identity)).map(entry => ({
        ...entry, tier: 'Unranked', tierLabel: undefined, spot: undefined,
      }))]
    }
  }
  if (universe.slug !== 'high-fantasy') return result
  const root = rosterPath(mounts.work, universe.slug), relationships = doc(join(root, 'cast', 'relationships.json'))
  return result.map(entry => entry.relationships ? entry : { ...entry, relationships: questLinks(root, type, entry.id, relationships) })
}

function rawEntries(mounts: Mounts, universe: Universe, type: ArtType, category?: ArtCategory): Entry[] {
  if (category) return entries(mounts, universe, type).map(entry => categoryEntry(mounts, universe, type, entry, category))
  const root = rosterPath(mounts.work, universe.slug)
  const bosses = type === 'bosses' && universe.slug === 'cyberpunk'
  const guestCast = join(root, roleCastFolder(universe.slug, root))
  const unified = bosses && unifiedBosses(guestCast)
  const indexRoot = universe.slug === 'farm-life' && type === 'bosses' && !existsSync(join(root, 'ranker', 'character-index.json')) ? join(root, 'enemies') : root
  const ranked = rankedEntries(root, isArtCategory(type) ? 'characters' : type, indexRoot, universe.slug === 'high-fantasy', roleCastFolder(universe.slug, root))
  if (ranked) {
    if (isArtCategory(type)) return ranked.map(entry => categoryEntry(mounts, universe, 'characters', entry, type))
    if (universe.slug === 'cyberpunk' && type === 'bosses') {
      if (unified) return ranked.map(entry => ({ ...entry, offDutyFolder: join(entry.folder, 'off-duty') }))
      const casual = new Map(castEntries(join(guestCast, 'casual', 'cast')).map(entry => [entry.id, entry]))
      return ranked.map(entry => ({ ...entry, offDutyFolder: casual.get(entry.id)?.folder }))
    }
    return ranked
  }
  if (isLieutenantAlbum(type)) return []
  if (type === 'characters' || isArtCategory(type)) {
    return rows(doc(join(root, 'cast', 'roster.json')).characters).flatMap((record) => {
      const name = str(record.name)
      const key = /^\.\.\/characters\/([a-z0-9-]+)\/character\.json$/.exec(str(record.record))?.[1]
      const referenceFolder = join(root, 'characters', key ?? '')
      const folder = isArtCategory(type) ? join(root, categoryFolder(type), 'characters', key ?? '') : referenceFolder
      return key && name ? [{ id: key, identity: safeAlbumId(record.id) ? record.id : undefined,
        name, key, folder, referenceFolder, tier: str(record.tier) }] : []
    })
  }
  const cast = castEntries(join(root, ...roleAlbumFolders(universe, type, root), 'cast'))
  if (!bosses) return cast
  if (unified) return cast.map((entry) => ({ ...entry, offDutyFolder: join(entry.folder, 'off-duty') }))
  const casual = new Map(castEntries(join(guestCast, 'casual', 'cast')).map((entry) => [entry.id, entry]))
  const active = new Set(cast.map((entry) => entry.id))
  return [...cast.map((entry) => ({ ...entry, offDutyFolder: casual.get(entry.id)?.folder })),
    ...[...casual.values()].filter((entry) => !active.has(entry.id))]
}

export function categories(mounts: Mounts, universe: Universe): ArtType[] {
  const root = rosterPath(mounts.work, universe.slug)
  if (Array.isArray(rankedIndex(root).elves)) return ['characters', 'bosses', ...lieutenantRoutes]
  if (universe.slug === 'high-fantasy') return ['characters', 'bosses', 'lieutenants']
  return (Object.keys(artTypes) as ArtType[]).filter((type) =>
    isArtCategory(type) || isLieutenantAlbum(type) ? false
      : type === 'characters' || children(join(root, ...roleAlbumFolders(universe, type, root), 'cast')).some((entry) => entry.isDirectory()) ||
        (type === 'bosses' && universe.slug === 'cyberpunk' && children(join(root, roleCastFolder(universe.slug, root), 'casual', 'cast')).some((entry) => entry.isDirectory())))
}

function study(folder: string, useLatest = true): { dir: string; manifest: Row; latest?: string } {
  const active = str(doc(join(folder, 'active-study.json')).activeVersion)
  const activeVersion = /^v\d+$/.test(active) ? active : undefined
  if (!activeVersion && !useLatest) return { dir: folder, manifest: {} }
  const versions = useLatest ? children(folder).filter((item) => item.isDirectory() && /^v\d+$/.test(item.name)).reverse() : []
  const version = activeVersion ?? versions[0]?.name
  const dir = version ? join(folder, version) : folder
  return { dir, manifest: doc(join(dir, 'manifest.json')), latest: versions[0]?.name }
}

function match(record: Row, entry: Entry) {
  return [record.characterKey, record.character, record.name].some((value) => keyOf(str(value)) === entry.key)
}

function approvedBaseArtNumber(look: Row) {
  const number = look.baseArtNumber
  const approval = row(look.approval)
  return typeof number === 'number' && Number.isSafeInteger(number) && number > 0 &&
    approval.status === 'approved' && approval.by === 'owner' &&
    hash(look.sha256) && approval.sha256 === look.sha256 ? number : undefined
}

export function library(mounts: Mounts, universe: Universe, type: ArtType, selectedCategory?: ArtCategory, deferMedia = false) {
  const root = rosterPath(mounts.work, universe.slug)
  const bosses = type === 'bosses' && universe.slug === 'cyberpunk'
  const roleDir = join(root, ...roleAlbumFolders(universe, type, root))
  const legacyCasual = bosses && !unifiedBosses(roleDir) ? join(roleDir, 'casual') : null
  const approvedWardrobeOnly = universe.slug === 'cyberpunk' &&
    (((type === 'characters' || bosses) && !selectedCategory) || selectedCategory === 'combat-sprites')
  const category = selectedCategory ?? (isArtCategory(type) ? type : undefined)
  const springRoster = usesFarmSpringBase(mounts, universe)
  const characterArt = type === 'characters' || isArtCategory(type)
  const published = characterArt
    ? { mount: 'art' as const, dir: join(mounts.art, 'universes', universe.slug) }
    : { mount: 'enemy' as const, dir: join(mounts.enemy, universe.slug) }
  let live: Row[] | undefined
  const liveLooks = () => live ??= (springRoster ? [] : rows(doc(join(published.dir, 'index.json')).looks)).filter((look) => {
    const { kind } = look
    if (category ? look.category !== category : Boolean(look.category)) return false
    if (type === 'bosses') return kind !== 'lieutenant' && (bosses || kind !== 'casual')
    if (type === 'lieutenants' || isLieutenantAlbum(type)) return kind === 'lieutenant'
    return true
  })
  const approvedDir = join(type === 'characters' ? root : roleDir,
    ...(selectedCategory ? [categoryFolder(selectedCategory)] : []), 'approved')
  const albumImage = (location: Location, file: unknown) => image(mounts, location, file, !deferMedia)
  let sources: { dir: string; manifest: Row }[] | undefined
  function approvedSources() {
    if (!sources) {
      sources = [{ dir: approvedDir, manifest: doc(join(approvedDir, 'manifest.json')) }]
      if (legacyCasual) {
        const dir = join(legacyCasual, ...(selectedCategory ? [categoryFolder(selectedCategory)] : []), 'approved')
        sources.push({ dir, manifest: doc(join(dir, 'manifest.json')) })
      }
    }
    return sources
  }

  function files(entry: Entry, splash = false, { limit = Infinity, verify = true, wardrobe }: {
    limit?: number; verify?: boolean; wardrobe?: { outfit: string; dir: string; manifest: Row }
  } = {}): Work[] {
    if (category) splash = artCategories[category].kind === 'splash'
    const farmBaseArt = universe.slug === 'farm-life' && !splash && !category
    const questBaseArt = universe.slug === 'high-fantasy' && !splash && !category
    const picked = new Map<string, Work>()
    const splashOrder = new Map<string, number>()
    const seenHashes = new Set<string>()
    const same = characterArt
      ? (look: Row) => match(look, entry)
      : (look: Row) => look.unitId === entry.id
    const groupFor = (look: Row, offDuty: boolean): Work['group'] => !bosses || splash ? undefined
      : look.kind === 'base' || look.look === 'combat-station' ? 'Shared'
        : look.kind === 'casual' || offDuty ? 'Off duty' : 'Combat'
    const keyFor = (slot: string, group: Work['group']) => slot && (group ? `${group}/${slot}` : slot)
    const add = (look: Row, location: Location, status: Work['status'], offDuty = false, baseArtNumber?: number) => {
      if (picked.size >= limit || retiredFarmGalleryArt(universe.slug, { ...look, category: category ?? look.category, kind: splash ? 'splash' : look.kind })) return
      if (universe.slug === 'farm-life' && retiredFarmAlbumArt(look)) return
      if (universe.slug === 'cyberpunk' && !splash && !category && retiredCyberpunkBaseArt(look)) return
      const slot = str(splash ? look.scene || look.id : look.outfit || look.look || look.id)
      if (wardrobe && wardrobe.outfit !== slot) return
      const group = groupFor(look, offDuty)
      const slotKey = keyFor(category ? str(look.id) : slot, group)
      const existing = verify ? picked.get(slotKey) : undefined
      if (!slotKey || (existing && !deferMedia)) return
      const hash = str(look.sha256)
      if (removedHashes.has(hash)) return
      if ((splash || category) && hash && seenHashes.has(hash)) return
      const url = image(mounts, location, location.mount === 'work' ? look.image : look.path, verify && !deferMedia)
      if (!url || (!verify && picked.has(url))) return
      if (existing) {
        if (existing.url !== url && !existing.alternatives?.some(image => image.url === url)) {
          (existing.alternatives ??= []).push({ url, status })
        }
        return
      }
      const farmSlot = farmBaseArt ? farmBaseArtSlot(slot) : undefined
      const displayName = farmBaseArt && slot === farmPajamaOutfit ? 'Pajamas'
        : questBaseArt ? questBaseArtNames.get(slot)
        : baseArtNumber !== undefined ? cyberpunkNumberedBaseArtNames.get(baseArtNumber) : undefined
      const label = farmSlot?.label ?? displayName ?? (str(look.title) || title(slot))
      const prefix = splash ? str(look.shortId) : ''
      const number = farmSlot?.number ?? baseArtNumber
      const baseArtGroup = questBaseArt && (look.baseArtGroup === 'date' || look.baseArtGroup === 'combat')
        ? look.baseArtGroup : undefined
      let wardrobeSelection: Work['wardrobeSelection']
      if (wardrobe && location.mount === 'work') {
        const approval = row(look.approval)
        const { outfit } = wardrobe
        const seasonal = outfit === 'spring' || outfit === 'summer' || outfit === 'fall'
        const outfitStyle = outfit === 'winter' ? look.winterStyle
          : outfit === 'farm-work' ? look.farmWorkStyle
          : outfit === farmPajamaOutfit ? look.pajamaStyle
          : outfit === 'wedding' ? look.weddingStyle
          : farmTransformationBases.some(base => base.outfit === outfit) ? look.magicalTransformationStyle : undefined
        const style = row(seasonal ? look[`${outfit}Style`] : outfitStyle ?? look.gardenPartyStyle)
        wardrobeSelection = {
          assetId: str(look.id), sha256: hash,
          approvedSha256: approval.status === 'approved' && approval.by === 'owner'
            ? str(approval.imageSha256 || approval.sha256) : '',
          variantId: str(style.variantId), fitSha256: str(style.fitSha256),
        }
      }
      picked.set(verify ? slotKey : url, {
        label: prefix ? prefix + ' · ' + label : label,
        url, status, ...(group ? { group } : {}), ...(look.baseline === true ? { baseline: true } : {}),
        ...(number !== undefined ? { baseArtNumber: number } : {}),
        ...(numberedBaseArt || farmBaseArt || questBaseArt ? { outfit: slot } : {}),
        ...(baseArtGroup ? { baseArtGroup } : {}),
        ...(wardrobeSelection ? { wardrobeSelection } : {}),
      })
      if (splash && typeof look.order === 'number' && Number.isFinite(look.order)) splashOrder.set(slotKey, look.order)
      if ((splash || category) && hash) seenHashes.add(hash)
    }
    const splashDir = join(root, 'splash-art')
    const splashDirs = characterArt ? [splashDir] : [
      join(roleDir, 'splash-art'), ...(legacyCasual ? [join(legacyCasual, 'splash-art')] : []), splashDir,
    ]
    const local = splash && !category ? splashDirs.map((dir) => ({ dir, manifest: doc(join(dir, 'manifest.json')) })) : approvedSources()
    const activeHashes = new Set(local.flatMap(({ manifest }) => rows(manifest.assets)).filter(same).map((look) => str(look.sha256)).filter(Boolean))
    // Respect local album removals even when a published copy still exists.
    const removedHashes = new Set(local.flatMap(({ manifest }) => rows(manifest.previousAssets))
      .filter(same).filter((look) => row(look.albumRemoval).status === 'removed-from-album')
      .map((look) => str(look.sha256)).filter((hash) => hash && !activeHashes.has(hash)))
    const numberedBaseArt = universe.slug === 'cyberpunk' && !splash && !category
    const localLooks = local.flatMap(({ dir, manifest }) => rows(manifest.assets).filter(same).map(look => ({
      look, dir, offDuty: legacyCasual !== null && contained(legacyCasual, dir),
      number: numberedBaseArt ? approvedBaseArtNumber(look) : undefined,
    })))
    // Numbered approvals lead the album and take precedence over an older active study for the same look.
    for (const { look, dir, offDuty, number } of localLooks
      .filter(item => item.number !== undefined).sort((a, b) => a.number! - b.number!)) {
      add(look, { mount: 'work', dir }, 'Approved', offDuty, number)
    }
    const addLocal = (look: Row, dir: string, offDuty = false) => {
      const accepted = look.ownerApproved === true || row(look.approval).status === 'approved'
      if (!accepted && (wardrobe || (approvedWardrobeOnly && !splash))) return
      add(look, { mount: 'work', dir }, accepted ? 'Approved' : 'In progress', offDuty)
    }
    const folders = [entry.folder, ...(entry.offDutyFolder ? [entry.offDutyFolder] : [])]
    if ((universe.slug === 'high-fantasy' || universe.slug === 'farm-life') && splash && !category) {
      const section = study(join(entry.folder, 'splash-art'))
      for (const look of rows(section.manifest.assets)) addLocal(look, section.dir)
    }
    if (characterArt || category || universe.slug === 'high-fantasy' || universe.slug === 'farm-life') {
      for (const [index, folder] of folders.entries()) {
        const active = wardrobe ?? study(folder)
        const own = splash && !category ? join(active.dir, 'splash-art') : active.dir
        const records = splash ? rows(doc(join(own, 'manifest.json')).assets) : rows(active.manifest.fullBodyAssets)
        for (const look of records) addLocal(look, own, index > 0)
      }
    }
    for (const { look, dir, offDuty, number } of localLooks) {
      if (number === undefined) addLocal(look, dir, offDuty)
    }
    for (const look of liveLooks().filter((look) => same(look) && (look.kind === 'splash') === splash)) {
      // Published category IDs wrap the local ID with the category and character key.
      const id = str(look.id)
      const prefix = category ? `${category}-${keyOf(str(look.character))}-` : ''
      if (prefix && id.startsWith(prefix) && picked.get(keyFor(id.slice(prefix.length), groupFor(look, false)))?.status === 'Approved') continue
      add(look, published, 'Published')
    }
    if (picked.size === 0 && !wardrobe && (!splash || category) && !approvedWardrobeOnly) {
      for (const [index, folder] of folders.entries()) {
        const active = study(folder)
        const last = active.latest ? join(folder, active.latest) : folder
        for (const dir of [last, join(last, 'images'), join(last, 'full-body')]) {
          for (const file of children(dir)) {
            if (file.isFile() && imageFile.test(file.name) && !/^face[-_.]|facial|mask|overview|splash|comparison/i.test(file.name)) {
              const stem = file.name.replace(imageFile, '')
              const outfit = farmBaseArt && farmBaseArtSlot(stem) ? stem : undefined
              addLocal({ id: file.name, title: title(stem), image: file.name, outfit }, dir, index > 0)
            }
          }
        }
      }
    }
    if (splash) {
      return [...picked.entries()]
        .sort(([a], [b]) => (splashOrder.get(a) ?? Number.MAX_SAFE_INTEGER) - (splashOrder.get(b) ?? Number.MAX_SAFE_INTEGER))
        .map(([, work]) => work)
    }
    const works = [...picked.values()]
    return farmBaseArt ? works.sort((a, b) =>
      (a.baseArtNumber ?? Number.MAX_SAFE_INTEGER) - (b.baseArtNumber ?? Number.MAX_SAFE_INTEGER)) : works
  }

  async function wardrobeLook(entry: Entry, outfit: string): Promise<Work | undefined> {
    if (universe.slug === 'farm-life' && retiredFarmAlbumOutfit(outfit)) return
    async function read(file: string): Promise<Row> {
      const normalFile = await realFileAsync(root, file)
      try { return normalFile ? row(JSON.parse((await readFile(normalFile, 'utf8')).replace(/^\uFEFF/, ''))) : {} }
      catch { return {} }
    }
    const version = str((await read(join(entry.folder, 'active-study.json'))).activeVersion)
    const dir = /^v\d+$/.test(version) ? join(entry.folder, version) : entry.folder
    const manifest = dir === entry.folder ? {} : await read(join(dir, 'manifest.json'))
    const candidates = files(entry, false, { verify: false, wardrobe: { outfit, dir, manifest } })
    for (const candidate of candidates) {
      const [, , , mount, ...parts] = candidate.url.split('/').map(decodeURIComponent)
      const base = mounts[mount as keyof Mounts]
      if (base && await mediaFileAsync(base, parts)) return candidate
    }
  }

  function baseProfile(entry: Entry) {
    if (category || universe.slug === 'high-fantasy') return ''
    const outfit = universe.slug === 'farm-life' ? 'spring' : 'outdoors'
    const active = realFile(root, join(entry.folder, 'active-study.json'))
    const version = active ? str(doc(active).activeVersion) : ''
    const dir = /^v\d+$/.test(version) ? join(entry.folder, version) : entry.folder
    const selected = dir === entry.folder ? null : realFile(root, join(dir, 'manifest.json'))
    const manifest = selected ? doc(selected) : {}
    const work = files(entry, false, { wardrobe: { outfit, dir, manifest } })
      .find(({ status, url }) => status === 'Approved' && url.startsWith('/_gallery/media/work/'))
    return work ? work.url + '?profile=1' : ''
  }

  function baseline(entry: Entry) {
    if (springRoster) return farmSpringBaseReference(mounts, entry)?.url ?? ''
    const folder = entry.referenceFolder ?? entry.folder
    const info = doc(join(folder, 'character.json'))
    const candidates = rows(info.references)
    if (universe.slug !== 'cyberpunk') return originalAuthoringReferences(mounts, universe, entry)[0]?.url ?? ''
    const pinned = entry.rankerReference && albumImage({ mount: 'work', dir: folder }, entry.rankerReference)
    if (pinned) return pinned
    const ref = candidates.find((item) => item.kind === 'art') ?? candidates.find((item) => item.kind === 'face')
    return albumImage({ mount: 'work', dir: folder }, ref?.file)
  }

  function portraits(entry: Entry): Portrait[] {
    const sharedDir = join(root, 'dialogue-portraits')
    const shared = doc(join(sharedDir, 'manifest.json'))
    const sets = new Map<string, Portrait>()
    const enemyPortrait = bosses || type === 'lieutenants' || isLieutenantAlbum(type)
    const belongs = (record: Row) => enemyPortrait && str(record.unitId) ? record.unitId === entry.id : match(record, entry)
    const retiredPortrait = (outfit: string) => universe.slug === 'cyberpunk' ? retiredCyberpunkOutfit(outfit)
      : universe.slug === 'farm-life' && (retiredPajamaOutfit(outfit) || retiredFarmAlbumOutfit(outfit))
    const sharedAssets = rows(shared.assets).filter(belongs)
    const approvedShared = bosses ? sharedAssets.filter(asset =>
      asset.neutralOwnerApproved === true || row(asset.approval).status === 'approved') : []
    const findFace = (index: Row, output: Row, mood: string, outfit: string) => {
      if (str(output.face)) return output.face
      const candidates = rows(index.faces).filter(face => face.expression === mood && belongs(face))
      const scoped = candidates.filter(face => Array.isArray(face.outfitScope) && face.outfitScope.includes(outfit))
      const applicable = scoped.length ? scoped : candidates.filter(face => face.outfitScope === undefined)
      const pin = str(output.faceSha256)
      if (!pin) return applicable.length === 1 ? applicable[0]?.file : undefined
      const pinned = applicable.filter(face => face.sha256 === pin)
      if (pinned.length) return pinned.length === 1 ? pinned[0]?.file : undefined
      return applicable.length === 1 && !str(applicable[0]?.sha256) ? applicable[0]?.file : undefined
    }
    const at = (v: unknown) => {
      const p = row(v)
      return typeof p.x === 'number' && typeof p.y === 'number' && Number.isInteger(p.x) && Number.isInteger(p.y)
        ? { x: p.x, y: p.y } : undefined
    }
    const add = (dir: string, record: Row, index: Row) => {
      const label = str(record.outfit)
      const location = { mount: 'work' as const, dir }
      if (!label || sets.has(label) || retiredPortrait(label)) return
      const originalBase = albumImage(location, record.base)
      if (!originalBase) return
      const album = row(record.album)
      const reviewed = row(album.approval).status === 'approved' ? rows(album.outputs) : []
      const revision = new Map(reviewed.map((output) => [output.expression, albumImage(location, output.image)]))
      const base = revision.get('neutral') ?? originalBase
      const states = rows(record.outputs).flatMap((output) => {
        const mood = str(output.expression)
        if (!mood || mood === 'neutral') return []
        const revised = revision.get(mood)
        if (revised) return [{ label: title(mood), image: revised }]
        const composed = albumImage(location, output.image)
        if (output.delivery === 'portrait') return composed ? [{ label: title(mood), image: composed }] : []
        const face = albumImage(location, findFace(index, output, mood, label))
        const position = at(output.position) ?? at(record.position)
        return composed || (face && position)
          ? [{ label: title(mood), image: composed, base: originalBase === base ? undefined : originalBase, face, at: position,
              ...(output.delivery === 'tile' ? { sourceOver: true } : {}) }] : []
      })
      sets.set(label, { label: title(label), base, states: [{ label: 'Neutral', image: base }, ...states] })
    }
    if (universe.slug === 'high-fantasy' || universe.slug === 'farm-life') {
      const section = study(join(entry.folder, 'dialogue-portraits'))
      for (const record of rows(section.manifest.assets)) add(section.dir, record, section.manifest)
    }
    // Approved dialogue sets lead the album. A selected study can still supply other outfits.
    for (const record of approvedShared) add(sharedDir, record, shared)
    for (const folder of [entry.folder, ...(entry.offDutyFolder ? [entry.offDutyFolder] : [])]) {
      const active = study(folder, approvedShared.length === 0)
      for (const record of rows(active.manifest.assets)) add(active.dir, record, active.manifest)
    }
    for (const record of sharedAssets) add(sharedDir, record, shared)
    if (type === 'characters' && !springRoster) {
      const location = { mount: 'art' as const, dir: join(published.dir, 'portraits') }
      const index = doc(join(location.dir, 'index.json'))
      const faces = new Map(rows(index.faces).map((face) => [face.id, face]))
      const replacements = new Map(rows(index.portraits).map((portrait) => [portrait.id, portrait]))
      // The index keys her by her folder when she was published, which can predate the roster's key (an apostrophe
      // once spelled out, say), so she is hers by that key or by her name, the rule her looks already follow.
      const hers = new Set([entry.key, ...rows(index.characters)
        .filter((c) => keyOf(str(c.name)) === entry.key).map((c) => str(c.id)).filter(Boolean)])
      const states = rows(index.states).filter((state) => hers.has(str(state.character)))
      for (const record of rows(index.bases).filter((asset) => hers.has(str(asset.character)))) {
        const outfit = str(record.outfit)
        if (retiredPortrait(outfit)) continue
        const base = image(mounts, location, record.path)
        if (!outfit || !base || sets.has(outfit)) continue
        const variants = states.filter((state) => state.base === record.id && state.expression !== 'neutral').flatMap<PortraitState>((state) => {
          if (str(state.portrait)) {
            const replacement = replacements.get(state.portrait)
            const composed = replacement?.outfit === outfit && replacement.character === state.character &&
              replacement.expression === state.expression && state.baseSha256 === record.sha256 &&
              replacement.sha256 === state.approvedSha256 ? image(mounts, location, replacement.path) : undefined
            return composed ? [{ label: title(str(state.expression)), image: composed }] : []
          }
          const face = image(mounts, location, faces.get(state.face)?.path)
          const position = at(state.at)
          return face && position ? [{ label: title(str(state.expression)), face, at: position,
            ...(state.delivery === 'tile' ? { sourceOver: true } : {}) }] : []
        })
        sets.set(outfit, { label: title(outfit), base, states: [{ label: 'Neutral', image: base }, ...variants] })
      }
    }
    return [...sets.values()]
  }

  return { files: (entry: Entry, splash = false) => files(entry, splash),
    wardrobeLook,
    cover: (entry: Entry) => files(entry, false, { limit: 1 })[0],
    coverCandidates: (entry: Entry) => files(entry, false, { verify: false }), baseProfile, baseline, portraits, approvedWardrobeOnly }
}
