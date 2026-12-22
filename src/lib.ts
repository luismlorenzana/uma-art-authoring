// Shared by Uma Character Art's scripts (CA4, AP73–AP82): which looks of a universe the owner approved, what a push sends
// to the app's bucket, the record that flags each look as published, and the scoped gcloud. A universe is a folder of
// private authoring, `content/<universe>/roster/approved/`, whose `manifest.json` binds the owner's
// approval to each PNG's SHA-256. Nothing here reads a picture's pixels, and nothing it reads or writes goes in git.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FLAG_SCRIPT } from './flag.js'
import { categoryFolder, artCategories, categoriesFor, retiredCyberpunkBaseArt, supportsCategory, type ArtCategory } from './art-categories.js'
import { authoring, content, SITE } from '../paths.mjs'
import { DUO_CATEGORY, duoDocument, duoStudy, readDuoRoster, type DuoAttribution } from './duos.js'
import { retiredFarmArt, retiredFarmHistoricalOutfit } from './farm-night-art.mjs'
import { farmOutfitSplashSlot, farmWardrobeRevision, matchesFarmOutfitBase, pinnedFarmOutfitSplash } from './farm-outfit-splashes.mjs'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { rosterDirectories, rosterPath, rosterSupportFile } from './workspace-layout.mjs'
export { authoring, content, SITE } from '../paths.mjs'

export const mirror = resolve(process.env.ART_DIR ?? resolve(content, 'published/art'))
/** The local copy of the published enemy boards, for the gallery: the 90 foes, never a Heroine. */
export const enemyMirror = resolve(process.env.ENEMY_ART_DIR ?? resolve(content, 'published/enemy-art'))
export const BUCKET = process.env.CONTENT_BUCKET ?? 'uma-platform-content'

export const INDEX = 'index.json', MANIFEST = 'manifest.json', GALLERY = 'review.html'
export const RECORD = 'publication.json', RECORD_SCRIPT = 'publication.js', FLAG_FILE = 'publication-flag.js'

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const isUniverse = (value: string): boolean => value.length <= 40 && KEBAB.test(value)
/** A universe's approved folder. */
export const approvedDir = (universe: string, base = authoring): string => rosterPath(base, universe, 'approved')
/** Every universe with an approved collection, by name. */
export function universesIn(base = authoring): string[] {
  return rosterDirectories(content, base).filter(id => isUniverse(id) && existsSync(join(approvedDir(id, base), MANIFEST)))
}

export const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
export const md5 = (bytes: Uint8Array) => createHash('md5').update(bytes).digest('base64')
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null)
const words = (id: string) => id.split('-').map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w)).join(' ')

/** A PNG's size from its header (the signature, then IHDR); null when the bytes aren't a PNG. */
export function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (bytes.byteLength < 24 || SIGNATURE.some((b, i) => bytes[i] !== b)) return null
  if (String.fromCharCode(bytes[12]!, bytes[13]!, bytes[14]!, bytes[15]!) !== 'IHDR') return null
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  return { width: view.getUint32(16), height: view.getUint32(20) }
}

/** A look the owner approved, whose file is still the one approved. */
export interface ApprovedLook {
  wardrobeRevision?: typeof farmWardrobeRevision
  sourceBaseSha256?: string
  duo?: DuoAttribution
  category?: ArtCategory
  id: string
  character: string
  outfit: string
  title: string
  /** The PNG, relative to the approved folder. */
  image: string
  bytes: number
  sha256: string
  width: number
  height: number
  approvedOn: string | null
  /** Where it was authored, when not the approved folder: `characters/<key>` (P174), `splash-art` (P175). */
  collection?: string
  /** A splash illustration rather than a full-body look (P175). */
  kind?: 'splash'
}
/** A look of the manifest that can't go out. `unapproved`: the owner hasn't approved it. `damaged`: the file or its entry
 *  isn't what was approved, so a copy published earlier stays as it is. */
export interface RefusedLook { id: string; image: string | null; kind: 'unapproved' | 'damaged'; why: string; collection?: string; character?: string; category?: ArtCategory; duo?: DuoAttribution }

// --- a character's own collection (P174)

export const STUDIES = 'characters'
/** A universe's splash art (P175): `<universe>/splash-art/manifest.json`, approved scene illustrations of a character. */
export const SPLASH = 'splash-art'
/** A name as a key: "Pilot One" is `pilot-one`. */
export const keyOf = (name: string) => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
/**
 * A character's own approved collection inside a universe, the layout ChatGPT uses for a character authored on her own:
 * `<universe>/characters/<key>/active-study.json` names the active version (and the owner's approval of it), whose
 * `manifest.json` holds her approved full-body looks (`fullBodyAssets`) and her dialogue portraits (`assets`, `faces`),
 * with paths relative to the version's folder.
 */
export interface CharacterStudy {
  key: string
  name: string
  /** `<universe>/characters/<key>`. */
  folder: string
  /** The active version's folder, `<folder>/<version>`. */
  versionDir: string
  manifest: Record<string, unknown>
}
/** The universe's character collections whose active version the owner approved, by key. */
export function characterStudies(universeDir: string): CharacterStudy[] {
  const canonical = join(universeDir, 'actors')
  const stable = existsSync(canonical)
  const aliasesFile = join(universeDir, 'ranker', 'saved-links.json')
  const legacySources = new Set<string>()
  if (stable && existsSync(aliasesFile) && !ownerPrivatePath(realpathSync(aliasesFile))) {
    const aliases = JSON.parse(readFileSync(aliasesFile, 'utf8')) as { paths?: Record<string, string> }
    for (const [source, target] of Object.entries(aliases.paths ?? {})) {
      if (/^characters\/[a-z0-9-]+$/.test(source) && /^actors\/[a-z0-9-]+$/.test(target)) legacySources.add(target)
    }
  }
  const root = stable ? canonical : join(universeDir, STUDIES)
  if (!existsSync(root)) return []
  const out: CharacterStudy[] = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !KEBAB.test(entry.name) || ownerPrivatePath(entry.name)) continue
    if (stable && !/^soul-[a-f0-9-]{36}$/.test(entry.name) && !legacySources.has('actors/' + entry.name)) continue
    const folder = join(root, entry.name), activeFile = join(folder, 'active-study.json')
    if (ownerPrivatePath(realpathSync(folder))) continue
    if (!existsSync(activeFile)) continue
    const active = JSON.parse(readFileSync(activeFile, 'utf8')) as unknown
    if (!object(active) || active.ownerApproved !== true || typeof active.activeVersion !== 'string' || !/^v\d{3}$/.test(active.activeVersion)) continue
    const versionDir = join(folder, active.activeVersion), manifestFile = join(versionDir, MANIFEST)
    if (!existsSync(manifestFile)) continue
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as unknown
    if (!object(manifest)) continue
    const names = object(manifest.characterNames) ? manifest.characterNames : {}
    const cardFile = join(folder, 'character.json')
    const card = stable && existsSync(cardFile) && !ownerPrivatePath(realpathSync(cardFile))
      ? JSON.parse(readFileSync(cardFile, 'utf8').replace(/^\uFEFF/, '')) as Record<string, unknown> : {}
    const key = stable ? text(card.key) ?? Object.keys(names)[0] ?? entry.name : entry.name
    if (!KEBAB.test(key)) continue
    const name = typeof names[key] === 'string' ? names[key] as string : text(card.name) ?? text(active.character) ?? words(key)
    out.push({ key, name, folder, versionDir, manifest })
  }
  return out.sort((a, b) => a.key.localeCompare(b.key))
}
/** A PNG a study's manifest names, resolved from its version folder; null unless it stays inside the character's folder. */
export function studyFile(study: Pick<CharacterStudy, 'folder' | 'versionDir'>, rel: unknown): string | null {
  const p = text(rel)
  if (!p || !p.endsWith('.png') || ownerPrivatePath(p)) return null
  const abs = resolve(study.versionDir, p)
  if (ownerPrivatePath(abs) || (existsSync(abs) && ownerPrivatePath(realpathSync(abs)))) return null
  return abs.startsWith(resolve(study.folder) + sep) ? abs : null
}
/** A path with forward slashes, as the galleries and the bucket write them. */
export const slashed = (p: string) => p.split(sep).join('/')
/** The collection a study's looks and pieces belong to, `characters/<key>`. */
export const studyCollection = (key: string) => `${STUDIES}/${key}`
export interface Collection {
  universe: string
  title: string
  style: string | null
  revision: number | null
  looks: ApprovedLook[]
  refused: RefusedLook[]
  /** Every look's id in the manifest's order, approved or refused: the order the gallery and the app show them in. */
  order: string[]
}

/** The approved collection as it is now: every look whose approval, hash and size hold, and every one that is refused. */
export function readCollection(universe: string, dir: string): Collection {
  if (!isUniverse(universe)) throw new Error(`A universe is a lowercase name joined by hyphens: ${universe}`)
  const file = join(dir, MANIFEST)
  if (!existsSync(file)) throw new Error(`No approved collection: ${file} doesn't exist.`)
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as unknown
  if (!object(manifest) || !Array.isArray(manifest.assets)) throw new Error(`${file} isn't an approved collection's manifest (no assets).`)
  const looks: ApprovedLook[] = [], refused: RefusedLook[] = [], order: string[] = [], seen = new Set<string>()
  const sharedFarmLooks = new Map<string, ApprovedLook>()
  // The approved folder's looks, then each character collection's (P174): an image of hers is named relative to the
  // approved folder, so the push and the flags read every look the same way.
  // Then the splash art (P175): its own kind, its ids prefixed by the character so two characters' scenes never collide.
  const splashDir = resolve(dir, '..', SPLASH), splashFile = join(splashDir, MANIFEST)
  const splash = existsSync(splashFile) ? JSON.parse(readFileSync(splashFile, 'utf8')) as unknown : null
  const splashAssets = object(splash) && Array.isArray(splash.assets) ? (splash.assets as unknown[]).filter(object)
    .map((a, i) => ({ a, rank: typeof a.order === 'number' ? a.order : i + 1000 })).sort((x, y) => x.rank - y.rank).map((x) => x.a) : []
  const sources: { asset: unknown; collection: string | null; kind?: 'splash'; category?: ArtCategory; id?: string; locate: (image: string | null) => string | null }[] = [
    ...(manifest.assets as unknown[]).map((asset) => ({
      asset, collection: null,
      locate: (image: string | null) => (image && /^[a-z0-9][a-z0-9._/-]{0,199}\.png$/.test(image) && !image.split('/').some((p) => p === '' || p.startsWith('.')) ? image : null),
    })),
    ...characterStudies(resolve(dir, '..')).flatMap((study) => (Array.isArray(study.manifest.fullBodyAssets) ? study.manifest.fullBodyAssets as unknown[] : []).map((asset) => ({
      asset, collection: studyCollection(study.key),
      locate: (image: string | null) => { const abs = studyFile(study, image); return abs ? slashed(relative(dir, abs)) : null },
    }))),
    ...splashAssets.map((asset) => {
      const who = text(asset.character) ?? (object(splash) ? text(splash.character) : null), own = text(asset.id)
      return {
        asset: { ...asset, character: who }, collection: SPLASH, kind: 'splash' as const, id: who && own ? `${keyOf(who)}-splash-${own}` : undefined,
        locate: (image: string | null) => {
          if (!image || !image.endsWith('.png')) return null
          const abs = resolve(splashDir, image)
          return abs.startsWith(splashDir + sep) ? slashed(relative(dir, abs)) : null
        },
      }
    }),
  ]
  for (const [category, config] of Object.entries(categoriesFor(universe)) as [ArtCategory, typeof artCategories[ArtCategory]][]) {
    if (category === DUO_CATEGORY) continue
    const root = resolve(dir, '..', categoryFolder(category)), approved = join(root, 'approved')
    const categoryManifest = existsSync(join(approved, MANIFEST)) ? JSON.parse(readFileSync(join(approved, MANIFEST), 'utf8')) as unknown : null
    const shared = object(categoryManifest) && Array.isArray(categoryManifest.assets) ? categoryManifest.assets as unknown[] : []
    const append = (assets: unknown[], folder: string, versionDir: string, name?: string) => {
      for (const asset of assets.filter(object)) {
        const who = text(asset.character) ?? name, own = text(asset.id)
        sources.push({
          asset: { ...asset, character: who }, category, collection: categoryFolder(category),
          ...(config.kind === 'splash' ? { kind: 'splash' as const } : {}),
          id: who && own ? `${category}-${keyOf(who)}-${own}` : undefined,
          locate: (image) => {
            const file = studyFile({ folder, versionDir }, image)
            return file ? slashed(relative(dir, file)) : null
          },
        })
      }
    }
    append(shared, root, approved)
    for (const study of characterStudies(root)) {
      const assets = config.kind === 'splash' ? study.manifest.assets : study.manifest.fullBodyAssets
      append(Array.isArray(assets) ? assets as unknown[] : [], study.folder, study.versionDir, study.name)
    }
  }
  const universeDir = resolve(dir, '..'), duoRoster = readDuoRoster(universeDir)
  for (const pair of duoRoster?.pairs ?? []) {
    const members = pair.members.map(id => duoRoster!.members.find(member => member.id === id)!)
    const owner = members.find(member => member.id === pair.owner && member.role === 'character')
    if (!owner) throw new Error('A duo splash needs a character owner.')
    const study = duoStudy(universeDir, pair), pointer = duoDocument(join(study.folder, 'active-study.json'))
    const approvedVersion = pointer.ownerApproved === true
    const selectedDir = approvedVersion ? study.versionDir : study.folder
    const manifest = duoDocument(join(selectedDir, MANIFEST))
    for (const asset of (Array.isArray(manifest.assets) ? manifest.assets : []).filter(object)) {
      const own = text(asset.id)
      sources.push({ asset: { ...asset, character: owner.name, outfit: text(asset.outfit) ?? 'duo', duo: { id: pair.id, members } },
        category: DUO_CATEGORY, kind: 'splash', collection: `categories/${DUO_CATEGORY}/pairs/${pair.id}`,
        id: own ? `duo-${pair.id}-${own}` : undefined,
        locate: image => { const file = studyFile({ folder: study.folder, versionDir: selectedDir }, image); return file ? slashed(relative(dir, file)) : null } })
    }
  }
  for (const { asset, collection, kind, category, id: named, locate } of sources) {
    if (!object(asset) || retiredFarmArt(universe, { ...asset, id: named ?? asset.id, kind, category })) continue
    if (universe === 'cyberpunk' && !category && retiredCyberpunkBaseArt({ baseArtNumber: asset.baseArtNumber, outfit: asset.outfit })) continue
    const standardFarmSplash = universe === 'farm-life' && kind === 'splash' && !category
    if (standardFarmSplash && !farmOutfitSplashSlot({ ...asset, id: named ?? asset.id })) continue
    const id = named ?? text(asset.id) ?? '(no id)', given = text(asset.image), image = locate(given), who = text(asset.character)
    const duo = category === DUO_CATEGORY ? asset.duo as DuoAttribution : undefined
    const refuse = (kind: RefusedLook['kind'], why: string) => { refused.push({ id, image: image ?? given, kind, why, ...(collection ? { collection } : {}), ...(who ? { character: who } : {}), ...(category ? { category } : {}), ...(duo ? { duo } : {}) }) }
    if (!KEBAB.test(id) || id.length > (category ? 160 : 80)) { refuse('damaged', 'its id isn’t a lowercase name joined by hyphens'); continue }
    const approval = object(asset.approval) ? asset.approval : {}
    if (seen.has(id)) {
      // Farm can register the same approved look in the shared and per-character albums.
      const shared = sharedFarmLooks.get(id)
      if (shared && collection?.startsWith(STUDIES + '/') && approval.status === 'approved' && approval.by === 'owner' &&
          shared.sha256 === asset.sha256 && approval.imageSha256 === shared.sha256 && shared.character === who &&
          shared.outfit === asset.outfit && shared.width === asset.width && shared.height === asset.height) continue
      refuse('damaged', 'its id is listed twice')
      continue
    }
    seen.add(id)
    order.push(id)
    if (approval.status !== 'approved' || approval.by !== 'owner') { refuse('unapproved', 'the owner hasn’t approved it'); continue }
    if (duo && !/^\d{4}-\d{2}-\d{2}$/.test(text(approval.on) ?? text(approval.date) ?? '')) { refuse('damaged', 'a duo splash needs dated owner approval'); continue }
    const character = text(asset.character), outfit = text(asset.outfit), hash = text(asset.sha256)
    if (!character || !outfit || !hash || !/^[a-f0-9]{64}$/.test(hash)) { refuse('damaged', 'its entry has no character, outfit or SHA-256'); continue }
    if (standardFarmSplash && (!pinnedFarmOutfitSplash({ ...asset, id, outfit, character }) || approval.imageSha256 !== hash)) {
      refuse('unapproved', 'the outfit splash needs its source-base hash and exact image approval'); continue
    }
    if (!image) { refuse('damaged', kind ? 'its image isn’t a PNG inside the splash art folder' : collection ? 'its image isn’t a PNG inside her folder' : 'its image isn’t a PNG inside the approved folder'); continue }
    const path = join(dir, image)
    if (!existsSync(path)) { refuse('damaged', 'its PNG is missing'); continue }
    if (ownerPrivatePath(image) || ownerPrivatePath(path) || ownerPrivatePath(realpathSync(path))) { refuse('damaged', 'private variants require the separate opaque publisher'); continue }
    const bytes = readFileSync(path)
    if (sha256(bytes) !== hash) { refuse('damaged', 'the PNG changed since it was approved'); continue }
    const size = pngSize(bytes)
    if (!size || size.width !== asset.width || size.height !== asset.height) { refuse('damaged', 'the PNG isn’t the size its entry says'); continue }
    const look: ApprovedLook = {
      id, character, outfit, title: text(asset.title) ?? words(outfit), image, bytes: bytes.byteLength, sha256: hash,
      width: size.width, height: size.height, approvedOn: text(approval.on) ?? text(approval.date), ...(collection ? { collection } : {}), ...(kind ? { kind } : {}), ...(category ? { category } : {}),
      ...(duo ? { duo } : {}),
      ...(standardFarmSplash ? { sourceBaseSha256: text(asset.sourceBaseSha256)! } : {}),
      ...(!kind && !category && universe === 'farm-life' && asset.wardrobeRevision === farmWardrobeRevision && approval.imageSha256 === hash
        ? { wardrobeRevision: farmWardrobeRevision } : {}),
    }
    looks.push(look)
    if (universe === 'farm-life' && collection === null) sharedFarmLooks.set(id, look)
  }
  return {
    universe, title: words(universe), style: text(manifest.style), revision: typeof manifest.revision === 'number' ? manifest.revision : null,
    looks: looks.filter(look => {
      if (!look.sourceBaseSha256 || matchesFarmOutfitBase(look, looks.filter(base => keyOf(base.character) === keyOf(look.character)))) return true
      refused.push({ id: look.id, image: look.image, character: look.character, collection: SPLASH, kind: 'unapproved', why: 'the splash does not match the selected fresh outfit base' })
      return false
    }), refused, order,
  }
}

// --- what the bucket holds

/** A published look: the approved PNG byte for byte, under a name that carries its hash. */
export interface PublishedLook {
  wardrobeRevision?: typeof farmWardrobeRevision
  sourceBaseSha256?: string
  duo?: DuoAttribution
  category?: string
  id: string
  character: string
  outfit: string
  title: string
  /** Relative to the universe's folder: `images/<id>.<16 hex>.png`. */
  path: string
  bytes: number
  sha256: string
  width: number
  height: number
  approvedOn: string | null
  publishedAt: string
  /** A splash illustration rather than a full-body look (P175); absent for a look. */
  kind?: 'splash'
}
/** A universe's index in the bucket, `art/universes/<universe>/index.json`: exactly what Character Art shows. */
export interface UniverseIndex {
  schemaVersion: 1
  kind: 'universe-art'
  universe: string
  title: string
  style: string | null
  revision: number | null
  publishedAt: string
  looks: PublishedLook[]
}
export const publishedPath = (look: Pick<ApprovedLook, 'id' | 'sha256'>): string => `images/${look.id}.${look.sha256.slice(0, 16)}.png`

export function parseIndex(source: string | null, universe: string): UniverseIndex | null {
  if (source === null) return null
  const value = JSON.parse(source) as unknown
  if (!object(value) || value.kind !== 'universe-art' || value.universe !== universe || !Array.isArray(value.looks)) throw new Error(`The bucket's ${INDEX} isn't the ${universe} universe's index.`)
  return value as unknown as UniverseIndex
}

export interface PushPlan {
  index: UniverseIndex
  /** Looks whose PNG goes up: new, or approved again with another picture. */
  upload: ApprovedLook[]
  unchanged: number
  /** Published looks that leave the index: no longer in the approved set, or no longer approved. Their files stay. */
  withdrawn: string[]
  /** Published looks kept as they are, because their local copy is damaged. */
  kept: string[]
  /** Nothing differs from the bucket's index. */
  same: boolean
}
/** Which looks a push may change, by id, outfit or character (`--only`); without one, every look. */
type SelectableLook = Pick<PublishedLook, 'id' | 'outfit' | 'character' | 'category' | 'duo'> & Partial<Pick<PublishedLook, 'kind' | 'title' | 'sha256'>>
export type Selection = ((look: SelectableLook) => boolean) | undefined
/** `--only pilot-one-pajamas,pajamas-playful,pilot-two`: a look is chosen when its id, its outfit or her key is named. */
export const selectionOf = (names: readonly string[]): Selection => {
  if (names.length === 0) return undefined
  const wanted = new Set(names)
  return (look) => wanted.has(look.id) || wanted.has(look.outfit) || wanted.has(keyOf(look.character)) || Boolean(look.duo && (wanted.has(look.duo.id) || look.duo.members.some(member => member.role === 'character' && (wanted.has(member.id) || wanted.has(member.key) || wanted.has(keyOf(member.name))))))
}
/** The characters this machine holds in a collection, by key: any look of hers is in the manifests, approved or not. */
export const heldCharacters = (collection: Pick<Collection, 'looks' | 'refused'>): Set<string> =>
  new Set([...collection.looks.map((l) => l.character), ...collection.refused.flatMap((r) => (r.character ? [r.character] : []))].map(keyOf))
/** The later revision, so a push from a machine that holds part of a universe never sets it back. */
export const newest = (a: number | null, b: number | null | undefined): number | null => (a === null ? b ?? null : typeof b === 'number' ? Math.max(a, b) : a)

/**
 * What a push sends. A look already published with the same picture keeps its date; the index lists the approved set.
 * With a selection, only the chosen looks change: a chosen approved look is published, a chosen published look that is
 * no longer approved leaves the index, and every other look stays exactly as the bucket has it, published or not.
 * Without one, a published look of a character this machine doesn't hold at all stays too (P189): her folder being
 * elsewhere isn't a withdrawal. Naming her with --only selects her looks.
 */
interface PublicationScope {
  retiredBaseArt?: ReadonlySet<string>
  eligibleCharacter?: (name: string) => boolean
}

export function planPush(collection: Collection, remote: UniverseIndex | null, now: string, select?: Selection,
  retiredSprites: ReadonlySet<string> = new Set(), retiredSplashes: ReadonlySet<string> = new Set(), scope: PublicationScope = {}): PushPlan {
  const retired = (look: SelectableLook) =>
    (!!look.sha256 && scope.retiredBaseArt?.has(look.sha256)) ||
    ((look.kind === 'splash' || look.category === 'duo-splash') && !!look.sha256 && retiredSplashes.has(look.sha256)) ||
    ((look.category === 'character-sprites' || look.category === 'combat-sprites') && !!look.sha256 && retiredSprites.has(look.sha256)) ||
    (collection.universe === 'farm-life' && !look.category && retiredFarmHistoricalOutfit(look.outfit)) ||
    (collection.universe === 'cyberpunk' && !look.category && retiredCyberpunkBaseArt(look))
  const eligible = scope.eligibleCharacter
  const current = collection.looks.filter(look => !retired(look) && (!eligible ||
    (look.duo ? look.duo.members.every(member => eligible(member.name)) : eligible(look.character))))
  const held = heldCharacters(collection)
  const heldDuos = new Set([...collection.looks, ...collection.refused].flatMap(look => look.duo ? [look.duo.id] : []))
  const categoryCharacters = new Set([...collection.looks, ...collection.refused].flatMap((look) =>
    look.category && look.character ? [look.category + '/' + keyOf(look.character)] : []))
  const chosen: NonNullable<Selection> = (look) => {
    if (retiredFarmArt(collection.universe, look)) return !select || select(look)
    if (collection.universe === 'cyberpunk' && !look.category && retiredCyberpunkBaseArt(look)) return !select || select(look)
    if (look.category && !supportsCategory(collection.universe, look.category)) return false
    if (look.duo && !heldDuos.has(look.duo.id)) return false
    if (collection.universe === 'farm-life' && look.kind === 'splash' && !look.category && !farmOutfitSplashSlot(look)) return false
    if (select) return select(look)
    return look.category ? categoryCharacters.has(look.category + '/' + keyOf(look.character)) : held.has(keyOf(look.character))
  }
  const before = new Map((remote?.looks ?? []).map((l) => [l.id, l]))
  const preserveFarmCatalog = collection.universe === 'farm-life' && !select
  const damaged = new Set(collection.refused.filter((r) => r.kind === 'damaged').map((r) => r.id))
  const upload: ApprovedLook[] = [], looks: PublishedLook[] = [], withdrawn: string[] = []
  for (const look of current) {
    const old = before.get(look.id), same = old?.sha256 === look.sha256
    if (!chosen(look)) {
      if (old && retired(old)) withdrawn.push(old.id)
      else if (old) looks.push(old)
      continue
    }
    if (preserveFarmCatalog && old && !retired(old) && !retiredFarmArt(collection.universe, old)) {
      looks.push(old)
      continue
    }
    if (!same) upload.push(look)
    const wardrobeRevision = look.wardrobeRevision ?? (same ? old?.wardrobeRevision : undefined)
    looks.push({
      ...{ id: look.id, character: look.character, outfit: look.outfit, title: look.title, path: publishedPath(look), bytes: look.bytes, sha256: look.sha256 }, ...(look.kind ? { kind: look.kind } : {}), ...(look.category ? { category: look.category } : {}),
      width: look.width, height: look.height, approvedOn: look.approvedOn, publishedAt: same ? old!.publishedAt : now,
      ...(look.duo ? { duo: look.duo } : {}),
      ...(wardrobeRevision ? { wardrobeRevision } : {}),
      ...(look.sourceBaseSha256 ? { sourceBaseSha256: look.sourceBaseSha256 } : {}),
    })
  }
  const here = new Set(current.map((l) => l.id))
  const gone = [...before.values()].filter((l) => !here.has(l.id))
  const canWithdraw = (look: PublishedLook) => retired(look) ||
    (!damaged.has(look.id) && chosen(look) &&
      (collection.universe !== 'farm-life' || retiredFarmArt(collection.universe, look)))
  const kept = gone.filter(look => !canWithdraw(look))
  withdrawn.push(...gone.filter(canWithdraw).map(look => look.id))
  withdrawn.sort()
  // In the manifest's order, a kept look where its entry still is.
  const place = new Map(collection.order.map((id, i) => [id, i]))
  const next = [...looks, ...kept]
  const nextById = new Map(next.map(look => [look.id, look]))
  const all = preserveFarmCatalog && remote
    ? [...remote.looks.flatMap(look => {
      const retained = nextById.get(look.id)
      return retained ? [retained] : []
    }), ...next.filter(look => !before.has(look.id))]
    : next.sort((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity))
  const head = { universe: collection.universe, title: collection.title, style: collection.style, revision: newest(collection.revision, remote?.revision) }
  const same = remote !== null && JSON.stringify({ ...head, looks: all }) === JSON.stringify({ universe: remote.universe, title: remote.title, style: remote.style, revision: remote.revision, looks: remote.looks })
  return {
    index: { schemaVersion: 1, kind: 'universe-art', ...head, publishedAt: same ? remote.publishedAt : now, looks: all },
    upload, unchanged: looks.filter((l) => !upload.some((u) => u.id === l.id)).length, withdrawn, kept: kept.map((l) => l.id).sort(), same,
  }
}

// --- the flag: which looks are published

export type LookState = 'published' | 'changed' | 'unpublished' | 'refused'
export interface LookFlag {
  id: string
  /** The PNG in the approved folder, as the gallery names it. */
  image: string | null
  state: LookState
  /** The approved picture's hash, when the entry holds. */
  sha256: string | null
  publishedAt: string | null
  /** Where the published copy is, inside the universe's folder in the bucket. */
  path: string | null
  /** Why a look can't go out, or what a push would do. */
  note: string | null
  /** `characters/<key>` for a look of a character's own collection (P174), `splash-art` for a splash (P175). */
  collection?: string
  kind?: 'splash'
}
/** The record kept beside the manifest, `approved/publication.json`: the published flag of every look in the manifest. */
export interface Publication {
  schemaVersion: 1
  kind: 'universe-art-publication'
  universe: string
  destination: string
  site: string
  checkedAt: string
  /** When the bucket's index last changed; null when nothing is published. */
  publishedAt: string | null
  revision: number | null
  counts: Record<LookState, number>
  looks: LookFlag[]
  /** Published looks the approved set no longer holds; the next push takes them off the index. */
  withdrawable: string[]
  /** What the record counts, for a gallery's line: "looks" when absent, "splash images" for the splash art (P175). */
  noun?: string
}

/**
 * Each look's flag, from the approved collection as it is now and the bucket's index: `published` (the approved picture
 * is the published one), `changed` (approved again with another picture since), `unpublished`, or `refused`.
 */
export function publicationOf(collection: Collection, remote: UniverseIndex | null, now: string, bucket = BUCKET): Publication {
  const there = new Map((remote?.looks ?? []).map((l) => [l.id, l]))
  const held = heldCharacters(collection)
  const from = (c?: string, kind?: 'splash') => ({ ...(c ? { collection: c } : {}), ...(kind ? { kind } : {}) })
  const looks: LookFlag[] = collection.looks.map((look): LookFlag => {
    const old = there.get(look.id)
    if (old?.sha256 === look.sha256) return { id: look.id, image: look.image, state: 'published', sha256: look.sha256, publishedAt: old.publishedAt, path: old.path, note: null, ...from(look.collection, look.kind) }
    if (old) return { id: look.id, image: look.image, state: 'changed', sha256: look.sha256, publishedAt: old.publishedAt, path: old.path, note: collection.universe === 'farm-life' ? 'Select this look to publish the approved replacement.' : 'Approved again with another picture; a push replaces the published one.', ...from(look.collection, look.kind) }
    return { id: look.id, image: look.image, state: 'unpublished', sha256: look.sha256, publishedAt: null, path: null, note: null, ...from(look.collection, look.kind) }
  })
  for (const r of collection.refused) {
    const old = there.get(r.id)
    looks.push({ id: r.id, image: r.image, state: 'refused', sha256: null, publishedAt: old?.publishedAt ?? null, path: old?.path ?? null, note: `Can’t publish: ${r.why}.${old ? ' An earlier picture is still published.' : ''}`, ...from(r.collection) })
  }
  const counts: Record<LookState, number> = { published: 0, changed: 0, unpublished: 0, refused: 0 }
  for (const l of looks) counts[l.state]++
  const listed = new Set(looks.map((l) => l.id))
  return {
    schemaVersion: 1, kind: 'universe-art-publication', universe: collection.universe,
    destination: `gs://${bucket}/art/universes/${collection.universe}/`, site: SITE, checkedAt: now,
    publishedAt: remote?.publishedAt ?? null, revision: collection.revision, counts, looks,
    // Only a character held here can lose a look; one whose folder is elsewhere stays as published (P189).
    withdrawable: collection.universe === 'farm-life' ? [] : [...there.values()].filter((l) => !listed.has(l.id) && !l.duo && held.has(keyOf(l.character)) &&
      (!l.category || supportsCategory(collection.universe, l.category))).map((l) => l.id).sort(),
  }
}

export const encode = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
export const write = (file: string, body: string): boolean => {
  if (existsSync(file) && readFileSync(file, 'utf8') === body) return false
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, body)
  return true
}

const BLOCK_START = '<!-- publication flags: written by pnpm art:push and pnpm art:status; keep this block -->'
const BLOCK_END = '<!-- /publication flags -->'
/** The gallery page with the script tags that draw the flags (each record's script, then the flag script), added before
 *  `</body>` once; the same page when they're in. */
export function withFlagTags(html: string, flagScript: string, records: readonly string[] = [RECORD_SCRIPT]): string {
  const block = `${BLOCK_START}${records.map((r) => `<script src="${r}"></script>`).join('')}<script src="${flagScript}"></script>${BLOCK_END}`
  const start = html.indexOf(BLOCK_START), end = html.indexOf(BLOCK_END)
  if (start !== -1 && end > start) return html.slice(0, start) + block + html.slice(end + BLOCK_END.length)
  const body = html.lastIndexOf('</body>')
  return body === -1 ? `${html}\n${block}\n` : `${html.slice(0, body)}${block}${html.slice(body)}`
}

/**
 * Flags a universe's looks where the owner reviews them: writes `publication.json` and `publication.js` beside the
 * manifest, the shared flag script at the universes' root, and the gallery's two script tags. The manifest, the
 * pictures and the rest of the gallery page are never touched. Says which files changed.
 */
/** A record that differs from the one on disk only by its check time keeps the old file, so a status run leaves no diff. */
export function stable<T extends { checkedAt: string }>(file: string, next: T): T {
  const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as T : null
  return before && JSON.stringify({ ...before, checkedAt: '' }) === JSON.stringify({ ...next, checkedAt: '' }) ? before : next
}
/** One collection's share of a publication record, its counts recounted; `image` re-expressed for its own pages. */
export function sliceOf(publication: Publication, collection: string | null, image: (path: string) => string = (p) => p, noun?: string, descendants = false): Publication {
  const looks = publication.looks.filter((l) => (l.collection ?? null) === collection || Boolean(descendants && collection && l.collection?.startsWith(collection + '/'))).map((l) => ({ ...l, image: l.image === null ? null : image(l.image) }))
  const counts: Record<LookState, number> = { published: 0, changed: 0, unpublished: 0, refused: 0 }
  for (const l of looks) counts[l.state]++
  // Withdrawals are the universe's, so they stay on the approved folder's record.
  return { ...publication, counts, looks, withdrawable: collection === null ? publication.withdrawable : [], ...(noun ? { noun } : {}) }
}
/**
 * A record as the script a gallery loads: it adds itself to `window.UMA_PUBLICATIONS` with its own address, so a page can
 * load several records (the looks, the splash art) and the flag script finds each picture where it really is (P175).
 */
export const recordScript = (record: unknown, from: string) =>
  `// Written by pnpm art:push and pnpm art:status from ${from}; the galleries read it.\n(window.UMA_PUBLICATIONS = window.UMA_PUBLICATIONS || []).push({ base: document.currentScript ? document.currentScript.src : null, record: ${JSON.stringify(record, null, 2)} });\n`
/** The script a character's pages read: her looks' record and, once flagged, her portraits' (P174). */
export function writeStudyScript(folder: string): boolean {
  const looks = join(folder, RECORD), portraits = join(folder, PORTRAIT_RECORD)
  const lines = ['// Written by pnpm art:push and pnpm art:status from publication.json and portraits-publication.json; her pages read it.']
  if (existsSync(looks)) lines.push(`(window.UMA_PUBLICATIONS = window.UMA_PUBLICATIONS || []).push({ base: document.currentScript ? document.currentScript.src : null, record: ${readFileSync(looks, 'utf8').trim()} });`)
  if (existsSync(portraits)) lines.push(`window.UMA_PORTRAIT_PUBLICATION = ${readFileSync(portraits, 'utf8').trim()};`)
  return write(join(folder, RECORD_SCRIPT), `${lines.join('\n')}\n`)
}
/** Her portraits' share of a universe's portrait record, beside her looks' (`characters/<key>/`). */
export const PORTRAIT_RECORD = 'portraits-publication.json'

export function writeFlags(dir: string, publication: Publication): string[] {
  const changed: string[] = []
  const recordFile = join(dir, RECORD)
  const record = stable(recordFile, sliceOf(publication, null))
  if (write(recordFile, encode(record))) changed.push(RECORD)
  if (write(join(dir, RECORD_SCRIPT), recordScript(record, RECORD))) changed.push(RECORD_SCRIPT)
  // The splash art keeps its own record in its folder, its images named from there (P175).
  const splashDir = resolve(dir, '..', SPLASH)
  const splash = sliceOf(publication, SPLASH, (p) => slashed(relative(splashDir, resolve(dir, p))), 'splash images')
  if (splash.looks.length) {
    const file = join(splashDir, RECORD), at = `../${SPLASH}`
    const kept = stable(file, splash)
    if (write(file, encode(kept))) changed.push(`${at}/${RECORD}`)
    if (write(join(splashDir, RECORD_SCRIPT), recordScript(kept, RECORD))) changed.push(`${at}/${RECORD_SCRIPT}`)
  }
  for (const category of Object.keys(categoriesFor(publication.universe)) as ArtCategory[]) {
    const collection = categoryFolder(category), categoryDir = resolve(dir, '..', collection, 'approved')
    const mine = sliceOf(publication, collection, (p) => slashed(relative(categoryDir, resolve(dir, p))), undefined, category === DUO_CATEGORY)
    if (!mine.looks.length && !existsSync(join(categoryDir, RECORD))) continue
    const record = stable(join(categoryDir, RECORD), mine), at = slashed(relative(dir, categoryDir))
    if (write(join(categoryDir, RECORD), encode(record))) changed.push(`${at}/${RECORD}`)
    if (write(join(categoryDir, RECORD_SCRIPT), recordScript(record, RECORD))) changed.push(`${at}/${RECORD_SCRIPT}`)
  }
  // Each character collection keeps its own record beside her active study, its images named from there.
  for (const study of characterStudies(resolve(dir, '..'))) {
    const mine = sliceOf(publication, studyCollection(study.key), (p) => slashed(relative(study.folder, resolve(dir, p))))
    if (mine.looks.length === 0) continue
    const file = join(study.folder, RECORD), at = slashed(relative(dir, study.folder))
    if (write(file, encode(stable(file, mine)))) changed.push(`${at}/${RECORD}`)
    if (writeStudyScript(study.folder)) changed.push(`${at}/${RECORD_SCRIPT}`)
  }
  return [...changed, ...tagGalleries(resolve(dir, '..'), 'approved')]
}

/** The folders of a universe whose galleries show flags: its approved looks, its dialogue portraits (CA5), its splash art. */
export const FLAGGED = { approved: 'approved', portraits: 'dialogue-portraits', splash: 'splash-art' } as const
/**
 * Puts the shared flag script at the universes' root and the right script tags in a universe's galleries: the approved
 * gallery reads its looks' record and, once the portraits are flagged, theirs too; the portraits' gallery reads its own.
 * Says which files changed, relative to the folder named by `from`.
 */
export function tagGalleries(universeDir: string, from: 'approved' | 'dialogue-portraits' | 'splash-art'): string[] {
  const changed: string[] = []
  const name = (folder: string, f: string) => (folder === from ? f : `../${folder}/${f}`)
  const flagFile = rosterSupportFile(universeDir, FLAG_FILE)
  if (write(flagFile, FLAG_SCRIPT)) changed.push(slashed(relative(join(universeDir, from), flagFile)))
  const has = (folder: string) => existsSync(join(universeDir, folder, RECORD_SCRIPT))
  const looks = has(FLAGGED.approved), portraits = has(FLAGGED.portraits), splash = has(FLAGGED.splash)
  const pages: [string, string[]][] = [
    [FLAGGED.approved, [...(looks ? [RECORD_SCRIPT] : []), ...(splash ? [`../${FLAGGED.splash}/${RECORD_SCRIPT}`] : []), ...(portraits ? [`../${FLAGGED.portraits}/${RECORD_SCRIPT}`] : [])]],
    [FLAGGED.portraits, portraits ? [RECORD_SCRIPT] : []],
    [FLAGGED.splash, splash ? [RECORD_SCRIPT] : []],
  ]
  for (const [folder, records] of pages) {
    const gallery = join(universeDir, folder, GALLERY)
    if (records.length && existsSync(gallery) && write(gallery, withFlagTags(readFileSync(gallery, 'utf8'), slashed(relative(dirname(gallery), flagFile)), records))) changed.push(name(folder, GALLERY))
  }
  // A character's own album (P174): her active version's page reads her record, one folder up.
  for (const study of characterStudies(universeDir)) {
    const gallery = join(study.versionDir, GALLERY)
    if (!existsSync(join(study.folder, RECORD_SCRIPT)) || !existsSync(gallery)) continue
    const flag = slashed(relative(study.versionDir, flagFile))
    if (write(gallery, withFlagTags(readFileSync(gallery, 'utf8'), flag, [`../${RECORD_SCRIPT}`]))) changed.push(slashed(relative(join(universeDir, from), gallery)))
  }
  return changed
}

// --- the push

/** A file of the universe's folder in the bucket. */
export interface RemoteFile { path: string; bytes: number; md5: string }
/** The bucket's side of a universe. The real one is gcloud; tests use a map. */
export interface Remote {
  /** A file's text and generation, or null when it isn't there. */
  read(path: string): { text: string; generation: string } | null
  /** Uploads every file of a folder under the universe, adding and replacing; never deletes. */
  uploadFolder(dir: string): void
  /** Uploads one file, only over that generation ('0': not there yet). False on a lost race. */
  uploadFile(file: string, path: string, ifGeneration: string): boolean
  /** Every file under the universe, with its size and MD5 (base64), as the bucket reports them. */
  list(wanted?: readonly string[]): RemoteFile[]
}

/** Reuse exact published bytes and stage only hardlinks to the ignored local mirror. */
export function uploadMissingMedia(remote: Remote, home: string, requested: readonly { id: string; path: string }[]): string[] {
  if (!requested.length) return []
  const root = realpathSync(home)
  const candidates = requested.map(item => {
    if (ownerPrivatePath(item.path) || item.path.split('/').some(part => !part || part.startsWith('.') || /[\\:\0]/.test(part))) {
      throw new Error('Unsafe media staging path.')
    }
    const mirror = realpathSync(join(root, item.path)), within = relative(root, mirror)
    if (!within || isAbsolute(within) || within === '..' || within.startsWith('..' + sep) || ownerPrivatePath(mirror)) {
      throw new Error('Media staging source is outside the local mirror.')
    }
    return { ...item, mirror }
  })
  const existing = new Map(remote.list(candidates.map(file => file.path)).map(file => [file.path, file]))
  const missing = candidates.filter(({ path, mirror }) => {
    const known = existing.get(path)
    if (!known) return true
    const bytes = readFileSync(mirror)
    if (known.bytes !== bytes.length || known.md5 !== md5(bytes)) {
      throw new Error('A published object differs from its hash-named local mirror. The index was not changed.')
    }
    return false
  })
  if (!missing.length) return []
  const stage = mkdtempSync(join(root, '.upload-'))
  try {
    let linked = 0
    for (const { path, mirror } of missing) {
      const to = join(stage, path)
      mkdirSync(dirname(to), { recursive: true })
      try {
        linkSync(mirror, to)
        linked++
      } catch (error) {
        if (!(error instanceof Error) || !('code' in error) || !['EXDEV', 'EPERM', 'ENOTSUP'].includes(String(error.code))) throw error
        remote.uploadFile(mirror, path, '0')
      }
    }
    if (linked) remote.uploadFolder(stage)
  } finally {
    if (relative(stage, realpathSync(stage)) !== '') throw new Error('Upload staging is outside the local mirror.')
    rmSync(stage, { recursive: true, force: true })
  }
  return missing.map(file => file.id)
}

export interface PushResult {
  universe: string
  uploaded: string[]
  unchanged: number
  withdrawn: string[]
  kept: string[]
  refused: RefusedLook[]
  /** The index was written (something changed). */
  indexed: boolean
  publication: Publication
  /** The local files the flags changed; empty on a dry run. */
  flagged: string[]
}

/**
 * `pnpm art:push <universe>`: sends the approved looks that aren't published yet (the PNGs, byte for byte), checks each
 * against the bucket's own size and MD5, then writes the index and, locally, the published flags. Nothing is deleted in
 * the bucket: a withdrawn look leaves the index and its file stays, with the bucket's older versions.
 */
export function push(universe: string, dir: string, mirrorDir: string, remote: Remote, now: string, options: PublicationScope & { dryRun?: boolean; only?: readonly string[]; category?: ArtCategory;
    retiredSprites?: ReadonlySet<string>; retiredSplashes?: ReadonlySet<string> } = {}): PushResult {
  if (options.category && !supportsCategory(universe, options.category)) throw new Error('This art category is not supported in ' + universe + '.')
  const collection = readCollection(universe, dir)
  const there = remote.read(INDEX)
  const before = parseIndex(there?.text ?? null, universe)
  if (options.category && ![...collection.looks, ...(before?.looks ?? [])].some((look) => look.category === options.category)) {
    throw new Error(`Nothing to publish: ${options.category} has no approved or published art.`)
  }
  if (collection.looks.length === 0 && !before) throw new Error(`Nothing to publish: ${universe} has no approved look whose PNG matches its manifest.`)
  const only = options.only ?? []
  if (only.length) {
    // A name that matches nothing is a typo: say so before anything moves.
    const known = [...collection.looks, ...(before?.looks ?? [])].filter((look) => options.category
      ? look.category === options.category : !look.category || supportsCategory(universe, look.category))
    const unknown = only.filter((name) => !known.some((look) => selectionOf([name])!(look)))
    if (unknown.length) throw new Error(`${universe}: --only names no approved or published look: ${unknown.join(', ')}.`)
  }
  const selected = selectionOf(only)
  const heldCategory = new Set([...collection.looks, ...collection.refused].flatMap((look) =>
    look.category === options.category && look.character ? [keyOf(look.character)] : []))
  const plan = planPush(collection, before, now, options.category
    ? (look) => look.category === options.category && (selected ? selected(look) : retiredFarmArt(universe, look) || heldCategory.has(keyOf(look.character)))
    : selected, options.retiredSprites, options.retiredSplashes, options)
  const result: PushResult = {
    universe, uploaded: plan.upload.map((l) => l.id), unchanged: plan.unchanged, withdrawn: plan.withdrawn, kept: plan.kept, refused: collection.refused,
    indexed: !plan.same, publication: publicationOf(collection, options.dryRun ? before : plan.index, now), flagged: [],
  }
  if (options.category) result.refused = result.refused.filter((look) => look.category === options.category)
  if (options.dryRun) return result
  // Only the pictures the new index lists from this machine: a look left unpublished, or one kept at its older picture
  // because --only didn't name it, stays off the bucket and the mirror.
  const listed = new Map(plan.index.looks.map((l) => [l.id, l.sha256]))
  const local = new Map(collection.looks.filter((l) => listed.get(l.id) === l.sha256).map((l) => [publishedPath(l), l]))
  // The mirror first: the same files at the same paths, for the local app.
  const home = join(mirrorDir, 'universes', universe)
  for (const [path, look] of local) {
    const to = join(home, path)
    if (existsSync(to) && sha256(readFileSync(to)) === look.sha256) continue
    mkdirSync(dirname(to), { recursive: true })
    copyFileSync(join(dir, look.image), to)
  }
  result.uploaded = uploadMissingMedia(remote, home, plan.upload.map(look => ({ id: look.id, path: publishedPath(look) })))
  // Read back before the index says so: every look this machine holds is in the bucket at its size and MD5.
  const inBucket = new Map(remote.list([...local.keys()]).map((f) => [f.path, f]))
  for (const [path, look] of local) {
    const file = inBucket.get(path)
    if (!file) throw new Error(`${universe}: ${path} isn't in the bucket after the upload. The index wasn't written; run the push again.`)
    if (file.bytes !== look.bytes || file.md5 !== md5(readFileSync(join(dir, look.image)))) throw new Error(`${universe}: the bucket's ${path} isn't the approved PNG. The index wasn't written.`)
  }
  if (!plan.same) {
    // The index goes last, and only over the one that was read: it never lists a look that isn't there.
    const file = join(home, INDEX)
    write(file, encode(plan.index))
    if (!remote.uploadFile(file, INDEX, there?.generation ?? '0')) throw new Error(`${universe}: the index changed in the bucket while pushing. Run it again.`)
  } else write(join(home, INDEX), encode(plan.index))
  result.flagged = writeFlags(dir, result.publication)
  return result
}

/** `pnpm art:status`: each look's flag against the bucket as it is now, written where the gallery reads it. Publishes nothing. */
export function status(universe: string, dir: string, remote: Remote, now: string): { publication: Publication; flagged: string[] } {
  const publication = publicationOf(readCollection(universe, dir), parseIndex(remote.read(INDEX)?.text ?? null, universe), now)
  return { publication, flagged: writeFlags(dir, publication) }
}

// --- gcloud

/** How to start gcloud on this platform (as the Ranker's scripts do): on Windows it is `gcloud.cmd`, run through the shell
 *  with every argument quoted. */
export function gcloudCommand(args: string[], platform: NodeJS.Platform = process.platform): { file: string; args: string[]; shell: boolean } {
  if (platform !== 'win32') return { file: 'gcloud', args, shell: false }
  if (args.some((a) => a.includes('"'))) throw new Error('A gcloud argument with a quote cannot be passed through cmd.exe.')
  return { file: 'gcloud.cmd', args: args.map((a) => `"${a}"`), shell: true }
}

/** How a failed gcloud call ended: the file isn't there, a guarded write lost its race, or anything else (no gcloud, no
 *  sign-in, no network), which must stop the tool rather than read as "nothing published". */
export function failureKind(stderr: string): 'missing' | 'precondition' | 'other' {
  if (/not found: 404|matched no objects|No URLs matched/i.test(stderr)) return 'missing'
  if (/412|precondition/i.test(stderr)) return 'precondition'
  return 'other'
}

/** gcloud storage, scoped to the owner's default configuration and the games' project; never `config set`. With
 *  `allow`, those failures return null; every other failure throws, with gcloud's own words. */
function gcloud(args: string[], allow: readonly ('missing' | 'precondition')[] = []): string | null {
  const command = gcloudCommand(['storage', ...args])
  try {
    return execFileSync(command.file, command.args, {
      env: { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: process.env.CLOUDSDK_CORE_PROJECT ?? 'uma-rpg' },
      stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: command.shell,
    })
  } catch (error) {
    const stderr = String((error as { stderr?: unknown }).stderr ?? (error as Error).message ?? '').replace(/^.*FutureWarning.*$|^\s*warnings\.warn.*$/gm, '').trim()
    const kind = failureKind(stderr)
    if (kind !== 'other' && allow.includes(kind)) return null
    throw new Error(`gcloud storage ${args[0]} failed, so nothing was decided from it: ${stderr || 'no message'}`)
  }
}

/** A universe's folder in the app's bucket, `gs://uma-platform-content/art/universes/<universe>/`. */
export const bucketRemote = (universe: string): Remote => remoteAt(`art/universes/${universe}`)

/** A folder of the app's bucket, `gs://uma-platform-content/<prefix>/`: a universe's looks (CA4), or a game's enemy looks
 *  (`enemy-art/<game>`, EA1). */
export function remoteAt(prefix: string, bucket = BUCKET): Remote {
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(prefix)) throw new Error(`A bucket folder is lowercase names joined by slashes: ${prefix}`)
  const base = `gs://${bucket}/${prefix}`
  const world = prefix === 'art/universes/farm-life' ? 'uma-farm'
    : prefix === 'art/universes/cyberpunk' || prefix === 'enemy-art/cyberpunk' ? 'uma-cyberpunk' : undefined
  return {
    read(path) {
      const generation = gcloud(['objects', 'describe', `${base}/${path}`, '--format=value(generation)'], ['missing'])?.trim()
      if (!generation) return null
      const body = gcloud(['cat', `${base}/${path}`])
      return body === null ? null : { text: body, generation }
    },
    uploadFolder(dir) { gcloud(['rsync', '--recursive', dir, base]) },
    uploadFile(file, path, ifGeneration) {
      const cache = prefix.startsWith('art-private/') ? ['--cache-control=private,no-store'] : []
      return gcloud(['cp', `--if-generation-match=${ifGeneration}`, ...cache, file, `${base}/${path}`], ['precondition']) !== null
    },
    list(wanted = []) {
      const out = gcloud(['objects', 'list', `${base}/**`, '--format=json(name,size,md5_hash)'], ['missing'])
      const start = `${prefix}/`
      const files = (JSON.parse(out?.trim() || '[]') as { name: string; size: string | number; md5_hash: string }[])
        .filter((f) => f.name.startsWith(start))
        .map((f) => ({ path: f.name.slice(start.length), bytes: Number(f.size), md5: f.md5_hash }))
      if (!world || !wanted.length) return files
      const existing = new Set(files.map(file => file.path))
      const paths = wanted.filter(path => !existing.has(path))
      if (!paths.length) return files
      const result = execFileSync(process.execPath, [fileURLToPath(new URL('./relocated-art.mjs', import.meta.url))], {
        input: JSON.stringify({ world, prefix, bucket, paths }), encoding: 'utf8', maxBuffer: 16 * 2 ** 20,
      })
      return files.concat(JSON.parse(result) as RemoteFile[])
    },
  }
}
