import { retiredFarmArt, retiredPajamaOutfit } from './farm-night-art.mjs'
import { farmOutfitSplashSlot, matchesFarmOutfitBase } from './farm-outfit-splashes.mjs'
import { artRoleOf } from './art-layout.js'
import { readdirSync, realpathSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { encode, keyOf, write } from './lib.js'
import { categoryFolder, artCategories, isArtCategory, type ArtCategory } from './art-categories.js'
import { unifiedBosses } from './bosses-layout.mjs'
import { contained, realFile, realFileAsync } from './gallery-lib.js'
import { galleryDocument } from './gallery-documents.js'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { approvedFarmTranslationBase } from './farm-sections.js'

import { questLinks, type QuestLink } from './quest-authoring.js'
import { albumIndexFile, isLieutenantAlbum, isSafeAlbumFolder, lieutenantAlbums, lieutenantRoutes, safeAlbumId, type RankedLink } from './ranker-album-data.js'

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
  'pajama-outfits': { singular: 'Character', label: artCategories['pajama-outfits'].label, folder: ['categories', 'pajama-outfits'] },
  'wedding-anniversary-outfits': { singular: 'Character', label: artCategories['wedding-anniversary-outfits'].label, folder: ['categories', 'wedding-anniversary-outfits'] },
  'pajama-splash': { singular: 'Character', label: artCategories['pajama-splash'].label, folder: ['categories', 'pajama-splash'] },
  'wedding-anniversary-splash': { singular: 'Character', label: artCategories['wedding-anniversary-splash'].label, folder: ['categories', 'wedding-anniversary-splash'] },
  'combat-sprites': { singular: 'Character', label: artCategories['combat-sprites'].label, folder: ['categories', 'combat-sprites'] },
} as const

export type Universe = typeof universes[number]
export type ArtType = keyof typeof artTypes
export function artTypePresentation(mounts: Mounts, universe: Universe, type: ArtType) {
  const normalized = artRoleOf(type)
  if (normalized) return { label: normalized.label, singular: normalized.label }

  if (universe.slug === 'farm-life' && type === 'bosses') return { label: 'Human Umas', singular: 'Human Uma' }
  if (universe.slug === 'high-fantasy') {
    if (type === 'characters') return { label: 'Umas', singular: 'Uma' }
    if (type === 'bosses') return { label: 'Humans', singular: 'Human' }
    if (type === 'lieutenants' && !Array.isArray(rankedIndex(join(mounts.work, universe.slug)).elves)) {
      return { label: 'Elves', singular: 'Elf' }
    }
  }
  return artTypes[type]
}
export type Mounts = Record<'work' | 'art' | 'enemy', string> & { profiles?: string }
type Row = Record<string, unknown>

export interface Entry {
  id: string
  name: string
  key: string
  folder: string
  offDutyFolder?: string
  referenceFolder?: string
  tier: string
  opponent?: string
  relationships?: (QuestLink | RankedLink)[]
  rankerReference?: string
}

export interface Work {
  label: string
  url: string
  status: 'Approved' | 'In progress' | 'Published'
  baseline?: true
  group?: 'Shared' | 'Combat' | 'Off duty'
  alternatives?: Pick<Work, 'url' | 'status'>[]
  frame?: { width: number; height: number; scale: number; x: number; y: number }
}

interface Location { mount: keyof Mounts; dir: string }

export interface PortraitState {
  label: string
  image?: string
  base?: string
  face?: string
  at?: { x: number; y: number }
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

function doc(path: string): Row {
  try { return row(galleryDocument(path)) }
  catch { return {} }
}

function children(path: string) {
  if (ownerPrivatePath(path)) return []
  try {
    const target = realpathSync(path)
    return ownerPrivatePath(target) ? [] : readdirSync(target, { withFileTypes: true })
      .filter(entry => !ownerPrivatePath(entry.name)).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
  }
  catch { return [] }
}

function mediaTarget(base: string, parts: string[]): string | null {
  if (!parts.length || ownerPrivatePath(parts.join('/')) || parts.some((part) => !part || part.startsWith('.') || /[/\\:\0]/.test(part))) return null
  const target = resolve(base, ...parts)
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
  const root = join(mounts.work, universe.slug)
  const role = type === 'characters' ? [] : artTypes[type].folder
  const folder = join(root, ...role, categoryFolder(category), 'characters', entry.id)
  const enemies = join(root, 'enemies')
  const offDutyFolder = type === 'bosses' && universe.slug === 'cyberpunk'
    ? unifiedBosses(enemies) ? join(folder, 'off-duty') : join(enemies, 'casual', categoryFolder(category), 'characters', entry.id)
    : undefined
  return { ...entry, referenceFolder: entry.referenceFolder ?? entry.folder, folder, offDutyFolder }
}

export function farmAuthoringReferences(mounts: Mounts, entry: Entry, legacyHuman = false) {
  const inputs = doc(join(entry.folder, 'farm-authoring-inputs.json'))
  const ready = inputs.kind === 'farm-authoring-inputs' && inputs.schemaVersion === 1
  const refs = ready ? rows(inputs.references) : legacyHuman ? rows(doc(join(entry.folder, 'character.json')).references) : []
  const labels: Record<string, string> = { art: 'Cyberpunk pilot suit', 'cyberpunk-base': 'Cyberpunk pilot suit', 'original-art': 'Original reference' }
  return [ready ? 'cyberpunk-base' : 'art', 'original-art'].flatMap(kind => {
    const ref = refs.find(ref => ref.kind === kind)
    const url = image(mounts, { mount: 'work', dir: entry.folder }, ref?.file)
    return url ? [{ label: labels[kind]!, url }] : []
  })
}

export function farmTranslationBaseline(mounts: Mounts, entry: Entry) {
  try {
    const base = approvedFarmTranslationBase(entry.folder, entry.id)
    return base && image(mounts, { mount: 'work', dir: entry.folder }, relative(entry.folder, base.file))
  } catch { return undefined }
}

function rankedIndex(root: string) {
  const index = doc(join(root, 'cast', albumIndexFile))
  return index.kind === 'ranker-albums' && index.schemaVersion === 1 ? row(index.albums) : {}
}

function rankedEntries(root: string, type: ArtType, indexRoot = root): Entry[] | undefined {
  if (type !== 'characters' && type !== 'bosses' && type !== 'lieutenants' && !isLieutenantAlbum(type)) return undefined
  const album = rankedIndex(indexRoot)[type]
  if (!Array.isArray(album)) return undefined
  return rows(album).flatMap(record => {
    const { folder, key, identity, name, tier } = record
    if (!isSafeAlbumFolder(folder, type) || !safeAlbumId(key) || !safeAlbumId(identity) ||
        typeof name !== 'string' || typeof tier !== 'string') return []
    const relationships = rows(record.links).flatMap<RankedLink>(link => {
      const type = str(link.type)
      return (type === 'characters' || type === 'bosses' || isLieutenantAlbum(type)) &&
        safeAlbumId(link.id) && typeof link.name === 'string' && typeof link.label === 'string'
        ? [{ type, id: link.id, name: link.name, label: link.label }] : []
    })
    return [{ id: type === 'characters' ? key : identity, key, name, folder: join(root, str(folder)), tier,
      opponent: str(record.opponent), relationships, rankerReference: str(record.rankerReference) }]
  })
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

export function entries(mounts: Mounts, universe: Universe, type: ArtType, category?: ArtCategory): Entry[] {
  const result = rawEntries(mounts, universe, type, category)
  if (universe.slug !== 'high-fantasy') return result
  const root = join(mounts.work, universe.slug), relationships = doc(join(root, 'cast', 'relationships.json'))
  return result.map(entry => entry.relationships ? entry : { ...entry, relationships: questLinks(root, type, entry.id, relationships) })
}

function rawEntries(mounts: Mounts, universe: Universe, type: ArtType, category?: ArtCategory): Entry[] {
  if (category) return entries(mounts, universe, type).map(entry => categoryEntry(mounts, universe, type, entry, category))
  const root = join(mounts.work, universe.slug)
  const bosses = type === 'bosses' && universe.slug === 'cyberpunk'
  const enemies = join(root, 'enemies')
  const unified = bosses && unifiedBosses(enemies)
  const indexRoot = universe.slug === 'farm-life' && type === 'bosses' ? join(root, 'enemies') : root
  const ranked = rankedEntries(root, isArtCategory(type) ? 'characters' : type, indexRoot)
  if (ranked) {
    if (isArtCategory(type)) return ranked.map(entry => ({ ...entry, referenceFolder: entry.folder,
      folder: join(root, categoryFolder(type), 'characters', entry.id) }))
    if (universe.slug === 'cyberpunk' && type === 'bosses') {
      if (unified) return ranked.map(entry => ({ ...entry, offDutyFolder: join(entry.folder, 'off-duty') }))
      const casual = new Map(castEntries(join(enemies, 'casual', 'cast')).map(entry => [entry.id, entry]))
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
      return key && name ? [{ id: key, name, key, folder, referenceFolder, tier: str(record.tier) }] : []
    })
  }
  const cast = castEntries(join(root, ...artTypes[type].folder, 'cast'))
  if (!bosses) return cast
  if (unified) return cast.map((entry) => ({ ...entry, offDutyFolder: join(entry.folder, 'off-duty') }))
  const casual = new Map(castEntries(join(enemies, 'casual', 'cast')).map((entry) => [entry.id, entry]))
  const active = new Set(cast.map((entry) => entry.id))
  return [...cast.map((entry) => ({ ...entry, offDutyFolder: casual.get(entry.id)?.folder })),
    ...[...casual.values()].filter((entry) => !active.has(entry.id))]
}

export function categories(mounts: Mounts, universe: Universe): ArtType[] {
  const root = join(mounts.work, universe.slug)
  if (Array.isArray(rankedIndex(root).elves)) return ['characters', 'bosses', ...lieutenantRoutes]
  if (universe.slug === 'high-fantasy') return ['characters', 'bosses', 'lieutenants']
  return (Object.keys(artTypes) as ArtType[]).filter((type) =>
    isArtCategory(type) || isLieutenantAlbum(type) ? false
      : type === 'characters' || children(join(root, ...artTypes[type].folder, 'cast')).some((entry) => entry.isDirectory()) ||
        (type === 'bosses' && universe.slug === 'cyberpunk' && children(join(root, 'enemies', 'casual', 'cast')).some((entry) => entry.isDirectory())))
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

export function library(mounts: Mounts, universe: Universe, type: ArtType, selectedCategory?: ArtCategory, deferMedia = false) {
  const root = join(mounts.work, universe.slug)
  const bosses = type === 'bosses' && universe.slug === 'cyberpunk'
  const roleDir = join(root, ...artTypes[type].folder)
  const legacyCasual = bosses && !unifiedBosses(roleDir) ? join(roleDir, 'casual') : null
  const approvedWardrobeOnly = universe.slug === 'cyberpunk' &&
    (((type === 'characters' || bosses) && !selectedCategory) || selectedCategory === 'combat-sprites')
  const category = selectedCategory ?? (isArtCategory(type) ? type : undefined)
  const characterArt = type === 'characters' || isArtCategory(type)
  const published = characterArt
    ? { mount: 'art' as const, dir: join(mounts.art, 'universes', universe.slug) }
    : { mount: 'enemy' as const, dir: join(mounts.enemy, universe.slug) }
  let live: Row[] | undefined
  const liveLooks = () => live ??= rows(doc(join(published.dir, 'index.json')).looks).filter((look) => {
    const { kind } = look
    if (category ? look.category !== category : Boolean(look.category)) return false
    if (type === 'bosses') return kind !== 'lieutenant' && (bosses || kind !== 'casual')
    if (type === 'lieutenants' || isLieutenantAlbum(type)) return kind === 'lieutenant'
    return true
  })
  const approvedDir = join(root, ...(type === 'characters' ? [] : artTypes[type].folder),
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

  function files(entry: Entry, splash = false, limit = Infinity, verify = true): Work[] {
    if (category) splash = artCategories[category].kind === 'splash'
    const picked = new Map<string, Work>()
    const splashOrder = new Map<string, number>()
    const seenHashes = new Set<string>()
    const same = characterArt
      ? (look: Row) => match(look, entry)
      : (look: Row) => look.unitId === entry.id
    const standardFarmSplash = universe.slug === 'farm-life' && splash && !category && characterArt
    const localBases = standardFarmSplash ? [
      ...approvedSources().flatMap(({ manifest }) => rows(manifest.assets).filter(same)),
      ...rows(study(entry.folder).manifest.fullBodyAssets),
    ].filter(base => row(base.approval).status === 'approved' && row(base.approval).by === 'owner')
      .map(base => row(base.approval).imageSha256 === base.sha256 ? base : { ...base, wardrobeRevision: undefined }) : []
    const groupFor = (look: Row, offDuty: boolean): Work['group'] => !bosses || splash ? undefined
      : look.kind === 'base' || look.look === 'combat-station' ? 'Shared'
        : look.kind === 'casual' || offDuty ? 'Off duty' : 'Combat'
    const keyFor = (slot: string, group: Work['group']) => slot && (group ? `${group}/${slot}` : slot)
    const add = (look: Row, location: Location, status: Work['status'], offDuty = false) => {
      if (picked.size >= limit || retiredFarmArt(universe.slug, { ...look, category, kind: splash ? 'splash' : look.kind })) return
      const character = str(look.character) || entry.name
      const standardSlot = standardFarmSplash ? farmOutfitSplashSlot(look, character) : null
      if (standardFarmSplash) {
        const selected = localBases.filter(base => base.outfit === look.outfit)
        const bases = selected.length ? selected : liveLooks().filter(base => same(base) && base.approvedOn)
        if (!standardSlot || status === 'In progress' ||
            (status === 'Approved' && (row(look.approval).by !== 'owner' || row(look.approval).imageSha256 !== look.sha256)) ||
            !matchesFarmOutfitBase(look, bases, character)) return
      }
      const slot = standardSlot ?? str(splash ? look.scene || look.id : look.outfit || look.look || look.id)
      const group = groupFor(look, offDuty)
      const slotKey = keyFor(category ? str(look.id) : slot, group)
      const keepBySlot = verify || standardFarmSplash
      const existing = keepBySlot ? picked.get(slotKey) : undefined
      if (!slotKey || (existing && (!deferMedia || standardFarmSplash))) return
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
      const label = str(look.title) || title(slot)
      picked.set(keepBySlot ? slotKey : url, {
        label: splash && str(look.shortId) ? str(look.shortId) + ' · ' + label : label,
        url, status, ...(group ? { group } : {}), ...(look.baseline === true ? { baseline: true } : {}),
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
    const addLocal = (look: Row, dir: string, offDuty = false) => {
      const accepted = look.ownerApproved === true || row(look.approval).status === 'approved'
      if (approvedWardrobeOnly && !splash && !accepted) return
      add(look, { mount: 'work', dir }, accepted ? 'Approved' : 'In progress', offDuty)
    }
    const folders = [entry.folder, ...(entry.offDutyFolder ? [entry.offDutyFolder] : [])]
    if ((universe.slug === 'high-fantasy' || universe.slug === 'farm-life') && splash && !category) {
      const section = study(join(entry.folder, 'splash-art'))
      for (const look of rows(section.manifest.assets)) addLocal(look, section.dir)
    }
    if (characterArt || category || universe.slug === 'high-fantasy' || universe.slug === 'farm-life') {
      for (const [index, folder] of folders.entries()) {
        const active = study(folder)
        const own = splash && !category ? join(active.dir, 'splash-art') : active.dir
        const records = splash ? rows(doc(join(own, 'manifest.json')).assets) : rows(active.manifest.fullBodyAssets)
        for (const look of records) addLocal(look, own, index > 0)
      }
    }
    for (const { dir, manifest } of local) {
      const offDuty = legacyCasual !== null && contained(legacyCasual, dir)
      for (const look of rows(manifest.assets).filter(same)) addLocal(look, dir, offDuty)
    }
    for (const look of liveLooks().filter((look) => same(look) && (look.kind === 'splash') === splash)) {
      // Published category IDs wrap the local ID with the category and character key.
      const id = str(look.id)
      const prefix = category ? `${category}-${keyOf(str(look.character))}-` : ''
      if (prefix && id.startsWith(prefix) && picked.get(keyFor(id.slice(prefix.length), groupFor(look, false)))?.status === 'Approved') continue
      add(look, published, 'Published')
    }
    if (picked.size === 0 && (!splash || category) && !approvedWardrobeOnly &&
      !(universe.slug === 'farm-life' && (category === 'pajama-outfits' || category === 'pajama-splash'))) {
      for (const [index, folder] of folders.entries()) {
        const active = study(folder)
        const last = active.latest ? join(folder, active.latest) : folder
        for (const dir of [last, join(last, 'images'), join(last, 'full-body')]) {
          for (const file of children(dir)) {
            if (file.isFile() && imageFile.test(file.name) && !/^face[-_.]|facial|mask|overview|splash|comparison/i.test(file.name)) {
              addLocal({ id: file.name, title: title(file.name.replace(imageFile, '')), image: file.name }, dir, index > 0)
            }
          }
        }
      }
    }
    return [...picked.entries()]
      .sort(([a], [b]) => splash ? (splashOrder.get(a) ?? Number.MAX_SAFE_INTEGER) - (splashOrder.get(b) ?? Number.MAX_SAFE_INTEGER) : 0)
      .map(([, work]) => work)
  }

  function baseline(entry: Entry) {
    const folder = entry.referenceFolder ?? entry.folder
    const info = doc(join(folder, 'character.json'))
    const candidates = rows(info.references)
    if (universe.slug === 'high-fantasy') {
      const base = row(info.authoringBase)
      const current = candidates.find(item => item.kind === 'art' && item.sourceUniverse === 'cyberpunk' &&
        item.sourceAssetId === base.imageId && item.sha256 === base.sha256)
      const approved = current && albumImage({ mount: 'work', dir: folder }, current.file)
      if (approved) return approved
    }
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
    const retiredPortrait = (outfit: string) => universe.slug === 'farm-life' && retiredPajamaOutfit(outfit)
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
        const face = albumImage(location, findFace(index, output, mood, label))
        const position = at(output.position) ?? at(record.position)
        return composed || (face && position)
          ? [{ label: title(mood), image: composed, base: originalBase === base ? undefined : originalBase, face, at: position }] : []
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
    if (type === 'characters') {
      const location = { mount: 'art' as const, dir: join(published.dir, 'portraits') }
      const index = doc(join(location.dir, 'index.json'))
      const faces = new Map(rows(index.faces).map((face) => [face.id, face]))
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
        const variants = states.filter((state) => state.base === record.id && state.expression !== 'neutral').flatMap((state) => {
          const face = image(mounts, location, faces.get(state.face)?.path)
          const position = at(state.at)
          return face && position ? [{ label: title(str(state.expression)), face, at: position }] : []
        })
        sets.set(outfit, { label: title(outfit), base, states: [{ label: 'Neutral', image: base }, ...variants] })
      }
    }
    return [...sets.values()]
  }

  return { files: (entry: Entry, splash = false) => files(entry, splash),
    cover: (entry: Entry) => files(entry, false, 1)[0],
    coverCandidates: (entry: Entry) => files(entry, false, Infinity, false), baseline, portraits, approvedWardrobeOnly }
}
