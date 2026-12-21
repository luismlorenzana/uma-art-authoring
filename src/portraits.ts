// A universe's dialogue portraits, published as their pieces (CA5, P169): every outfit's neutral waist-up crop, every
// expression's face layer, and the recipe that puts them together, so a game composes any of the states itself. Uma
// Character Art shows the pieces on each Uma's page but never composes a state (the owner: "just wiring and uploading the
// pieces is good enough", then "the pieces are visible in the page though right?"). The source is
// `<universe>/dialogue-portraits/`, whose `approval.json` binds each approved state to the exact crop, face and position
// it was made from; a piece goes up only when its file still has the hash the owner approved. Nothing is deleted online.
// Each character's own collection (`characters/<key>/`, P174) adds hers, so a universe may have no shared folder at all.
// A push changes only the characters it reads (all held here, or those `--only` names); every other character's pieces
// and states stay in the recipe as the bucket has them (P189).
import { retiredCyberpunkBaseArt } from './art-categories.js'
import { retiredFarmHistoricalOutfit, retiredNightOutfit } from './farm-night-art.mjs'
import { rosterPath } from './workspace-layout.mjs'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { ownerPrivatePath } from './owner-private-boundary.js'
import {
  authoring, BUCKET, characterStudies, encode, FLAGGED, isUniverse, md5, newest, pngSize, PORTRAIT_RECORD, RECORD, RECORD_SCRIPT, sha256, slashed, stable, studyFile,
  tagGalleries, universesIn, uploadMissingMedia, write, writeStudyScript, type CharacterStudy, type Remote,
} from './lib.js'

import { emptyDerivedRetirements, retirePortraitPieces } from './derived-retirements.js'

export const PORTRAITS_INDEX = 'portraits/index.json'
/** A universe's dialogue portrait collection, beside its approved looks. */
export const portraitsDir = (universe: string, base = authoring): string => rosterPath(base, universe, FLAGGED.portraits)
/** A universe's shared portrait collection: its manifest and the owner's approval record, both there. */
const hasShared = (dir: string) => existsSync(join(dir, 'manifest.json')) && existsSync(join(dir, 'approval.json'))
/** A character's own collection that holds dialogue portrait crops (P174). */
const hasPortraits = (study: CharacterStudy) => Array.isArray(study.manifest.assets) && study.manifest.assets.length > 0
/** The universes with dialogue portraits: a shared approved collection, or a character's own collection with crops. */
export const portraitUniverses = (base = authoring): string[] =>
  universesIn(base).filter((u) => hasShared(portraitsDir(u, base)) || characterStudies(rosterPath(base, u)).some(hasPortraits))

/** How a state is put together, written into the index for the games. */
export const BLEND = 'The neutral state is the base alone. Any other state draws its face over the base with its top-left corner at (x, y), no scaling or rotation: for each face pixel with alpha a > 0, each colour channel becomes round(base × (1 − a/255) + face × a/255), and pixels outside the face are the base unchanged.'

interface Piece { id: string; character: string; path: string; bytes: number; sha256: string; width: number; height: number }
interface PortraitFrame { x: number; y: number; width: number; height: number }
export interface PortraitBase extends Piece { outfit: string; commandFrame?: PortraitFrame }
export interface PortraitFace extends Piece { expression: string }
export interface PortraitReplacement extends Piece { outfit: string; expression: string }
export interface PortraitState {
  character: string
  outfit: string
  expression: string
  /** The base's id. */
  base: string
  /** The face's id; null for the neutral state, which is the base alone. */
  face: string | null
  /** Where the face's top-left corner goes on the base; null for the neutral state. */
  at: { x: number; y: number } | null
  /** SHA-256 of the approved finished PNG. Whole-portrait delivery sends those same bytes. */
  approvedSha256: string | null
  /** Cyberpunk's sparse workflow approves composite RGBA pixels without a flattened PNG. */
  approvedHashKind?: 'rgba'
  /** A whole-portrait replacement and its approved neutral. Both are optional for legacy tile states. */
  portrait?: string
  baseSha256?: string
  /** A tile verified against a finished portrait using source-over. */
  delivery?: 'tile'
}
/** The bucket's `art/universes/<universe>/portraits/index.json`: the pieces and the recipe. Paths are under `portraits/`. */
export interface PortraitIndex {
  schemaVersion: 1
  kind: 'universe-portraits'
  universe: string
  revision: number | null
  approvedOn: string | null
  publishedAt: string
  size: { width: number; height: number }
  faceSize: { width: number; height: number }
  blend: string
  characters: { id: string; name: string }[]
  outfits: string[]
  expressions: string[]
  bases: PortraitBase[]
  faces: PortraitFace[]
  portraits?: PortraitReplacement[]
  states: PortraitState[]
}
/** The approved collection as it is on this machine, with each piece's local file and every reason it can't go out. */
export interface PortraitSet {
  universe: string
  revision: number | null
  approvedOn: string | null
  characters: { id: string; name: string }[]
  outfits: string[]
  expressions: string[]
  size: { width: number; height: number }
  faceSize: { width: number; height: number }
  bases: (PortraitBase & { file: string })[]
  faces: (PortraitFace & { file: string })[]
  portraits: (PortraitReplacement & { file: string })[]
  states: PortraitState[]
  problems: string[]
}

const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null)
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : [])
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/
const json = (file: string): Record<string, unknown> => {
  const value = JSON.parse(readFileSync(file, 'utf8')) as unknown
  if (!object(value)) throw new Error(`${file} isn't a JSON object.`)
  return value
}
const at = (v: unknown): { x: number; y: number } | null =>
  object(v) && Number.isSafeInteger(v.x) && Number.isSafeInteger(v.y) ? { x: v.x as number, y: v.y as number } : null
function frame(v: unknown, size: { width: number; height: number }): PortraitFrame | null {
  const position = at(v)
  if (!position || !object(v) || !Number.isSafeInteger(v.width) || !Number.isSafeInteger(v.height)) return null
  const width = v.width as number, height = v.height as number
  if (position.x < 0 || position.y < 0 || width < 1 || height < 1 || position.x + width > size.width || position.y + height > size.height) return null
  return { ...position, width, height }
}
/** A local file inside the collection's folder, or null. */
const inside = (dir: string, rel: unknown): string | null => {
  const p = text(rel)
  if (!p || p.includes('\\') || p.includes(':') || p.split('/').some((s) => s === '' || s.startsWith('.')) || !p.endsWith('.png') || ownerPrivatePath(join(dir, p))) return null
  return p
}

/**
 * Reads the approved collection: `approval.json` (the owner's approval, each state's crop hash, face hash and position)
 * and `manifest.json` (where each crop and face is, and the characters and order), then each character's own collection
 * (`characters/<key>/`, P174), whose manifest holds the same records with the owner's approval on each state. A piece is
 * listed only when its file has the approved hash and size; anything else is a problem, and a push with problems sends
 * nothing. Every piece's `file` is relative to `dir`.
 */
function retiredWardrobePortrait(universe: string, outfit: string) {
  return universe === 'farm-life' && retiredFarmHistoricalOutfit(outfit) ||
    (universe === 'cyberpunk' && retiredCyberpunkBaseArt({ outfit }))
}

export function readPortraits(universe: string, dir: string, only: readonly string[] = []): PortraitSet {
  if (!isUniverse(universe)) throw new Error(`A universe is a lowercase name joined by hyphens: ${universe}`)
  const shared = hasShared(dir), studies = characterStudies(resolve(dir, '..')).filter(hasPortraits)
  if (!shared && studies.length === 0) throw new Error(`No approved dialogue portraits: neither ${join(dir, 'manifest.json')} and approval.json, nor a character's own collection with crops.`)
  const manifest = shared ? json(join(dir, 'manifest.json')) : {}, approval = shared ? json(join(dir, 'approval.json')) : {}
  /** With --only, the named characters alone are read; nothing else counts, not even its problems. */
  const wanted = (character: string) => only.length === 0 || only.includes(character)
  const dates: string[] = []
  const problems: string[] = []
  const characters: { id: string; name: string }[] = [], outfits: string[] = [], expressions: string[] = []
  const bases: PortraitSet['bases'] = [], faces = new Map<string, PortraitSet['faces'][number]>()
  const portraits: PortraitSet['portraits'] = [], states: PortraitState[] = []
  let size: { width: number; height: number } | null = null, faceSize: { width: number; height: number } | null = null
  const union = (into: string[], from: string[]) => { for (const v of from) if (!into.includes(v)) into.push(v) }

  /** One collection: its approved entries (a crop's hash, then each state's face hash and position), its manifest's records,
   *  and how its paths resolve to a file and a name relative to `dir`. */
  interface Source {
    label: string
    entries: Record<string, unknown>[]
    manifest: Record<string, unknown>
    locate: (rel: unknown) => { abs: string; file: string } | null
  }
  const ingest = (src: Source) => {
    const names = object(src.manifest.characterNames) ? src.manifest.characterNames : {}
    const mine = Object.entries(names).filter(([id, n]) => KEBAB.test(id) && typeof n === 'string' && wanted(id)).map(([id, n]) => ({ id, name: n as string }))
    for (const c of mine) if (!characters.some((x) => x.id === c.id)) characters.push(c)
    const retired = new Set(strings(src.manifest.retiredOutfits))
    const retiredByScope = (outfit: string) => retiredWardrobePortrait(universe, outfit) ||
      (universe === 'farm-life' && retiredNightOutfit(outfit))
    const ownOutfits = strings(src.manifest.outfits).filter((o) => !retired.has(o) && !retiredByScope(o)), ownExpressions = strings(src.manifest.expressions)
    if (mine.length) { union(outfits, ownOutfits); union(expressions, ownExpressions) }
    const neutral = ownExpressions[0] ?? 'neutral'
    const assets = Array.isArray(src.manifest.assets) ? (src.manifest.assets as unknown[]).filter(object) : []
    const faceRecords = Array.isArray(src.manifest.faces) ? (src.manifest.faces as unknown[]).filter(object) : []

    /** A local PNG with the approved hash; its bytes and size, or a problem. */
    const piece = (rel: unknown, hash: unknown, what: string): { file: string; bytes: number; sha256: string; width: number; height: number } | null => {
      const found = src.locate(rel)
      if (!found || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)) { problems.push(`${what}: no PNG or no approved hash`); return null }
      if (!existsSync(found.abs)) { problems.push(`${what}: ${found.file} is missing`); return null }
      if (ownerPrivatePath(realpathSync(found.abs))) { problems.push(`${what}: unavailable source PNG`); return null }
      const bytes = readFileSync(found.abs)
      if (sha256(bytes) !== hash) { problems.push(`${what}: ${found.file} changed since it was approved`); return null }
      const dims = pngSize(bytes)
      if (!dims) { problems.push(`${what}: ${found.file} isn't a PNG`); return null }
      return { file: found.file, bytes: bytes.byteLength, sha256: hash, ...dims }
    }

    for (const entry of src.entries) {
      const character = text(entry.character), outfit = text(entry.outfit)
      if (character && !wanted(character)) continue
      const what = `${character ?? '?'} ${outfit ?? '?'}`
      if (!character || !outfit || !KEBAB.test(character) || !KEBAB.test(outfit)) { problems.push(`${what}: an approval entry without a character or outfit`); continue }
      if (retiredByScope(outfit)) continue
      if (retired.has(outfit) || !ownOutfits.includes(outfit)) { problems.push(`${what}: the outfit isn’t a current one`); continue }
      if (!mine.some((c) => c.id === character)) { problems.push(`${what}: the character has no name in ${src.label}`); continue }
      const record = assets.find((a) => a.character === character && a.outfit === outfit)
      if (!record) { problems.push(`${what}: ${src.label} has no crop for it`); continue }
      const base = piece(record.base, entry.baseSha256, `${what} crop`)
      if (!base) continue
      size ??= { width: base.width, height: base.height }
      if (base.width !== size.width || base.height !== size.height) { problems.push(`${what} crop: ${base.width}×${base.height}, not ${size.width}×${size.height}`); continue }
      const id = `${character}-${outfit}`
      if (bases.some((b) => b.id === id)) { problems.push(`${what}: approved twice`); continue }
      const commandFrame = universe === 'cyberpunk' ? frame(entry.commandFrame, base) : null
      if (universe === 'cyberpunk' && entry.commandFrame !== undefined && !commandFrame) {
        problems.push(`${what}: invalid approved Command frame`)
        continue
      }
      bases.push({ id, character, outfit, path: `bases/${id}.${base.sha256.slice(0, 16)}.png`, ...base,
        ...(commandFrame ? { commandFrame } : {}) })
      states.push({ character, outfit, expression: neutral, base: id, face: null, at: null, approvedSha256: null })
      const seen = new Set<string>()
      for (const output of (Array.isArray(entry.outputs) ? (entry.outputs as unknown[]) : []).filter(object)) {
        const expression = text(output.expression)
        if (!expression || !KEBAB.test(expression) || expression === neutral || !ownExpressions.includes(expression) || seen.has(expression)) {
          problems.push(`${what}: a state without a unique known expression`)
          continue
        }
        seen.add(expression)
        if (output.delivery === 'portrait') {
          if (universe !== 'cyberpunk' || !commandFrame || output.faceSha256 != null || output.position != null) {
            problems.push(`${what} ${expression}: portrait replacement requires an approved Cyberpunk Command frame and no face layer`)
            continue
          }
          const recordOutput = (Array.isArray(record.outputs) ? record.outputs.filter(object) : [])
            .find(candidate => candidate.expression === expression)
          const full = piece(recordOutput?.image ?? output.image, output.sha256, `${what} ${expression} portrait`)
          if (!full) continue
          if (full.width !== base.width || full.height !== base.height) {
            problems.push(`${what} ${expression}: portrait replacement dimensions differ from neutral`)
            continue
          }
          const portrait = `${id}--${expression}`
          portraits.push({ id: portrait, character, outfit, expression, path: `portraits/${portrait}.${full.sha256.slice(0, 16)}.png`, ...full })
          states.push({ character, outfit, expression, base: id, face: null, at: null,
            portrait, baseSha256: base.sha256, approvedSha256: full.sha256 })
          continue
        }
        const position = at(output.position)
        if (!position || output.delivery !== undefined && output.delivery !== 'tile') {
          problems.push(`${what}: a tile state without a valid delivery and position`)
          continue
        }
        const matching = faceRecords.filter((f) => f.character === character && f.expression === expression)
        const scoped = matching.filter((f) => strings(f.outfitScope).includes(outfit))
        const available = scoped.length ? scoped : matching.filter((f) => f.outfitScope === undefined)
        if (available.length !== 1) {
          problems.push(available.length ? `${what} ${expression}: more than one face for this outfit` : `${character} ${expression} face: ${src.label} has no face for it`)
          continue
        }
        const faceRecord = available[0]!
        const scope = strings(faceRecord.outfitScope).sort()
        if (scope.some((key) => !KEBAB.test(key))) { problems.push(`${what} ${expression}: invalid face outfit scope`); continue }
        const faceId = scope.length ? `${character}--${scope[0]}--${expression}` : `${character}-${expression}`
        let face = faces.get(faceId)
        if (!face) {
          const found = piece(faceRecord.file, output.faceSha256, `${character} ${expression} face`)
          if (!found) continue
          faceSize ??= { width: found.width, height: found.height }
          if (found.width !== faceSize.width || found.height !== faceSize.height) { problems.push(`${character} ${expression} face: ${found.width}×${found.height}, not ${faceSize.width}×${faceSize.height}`); continue }
          face = { id: faceId, character, expression, path: `faces/${faceId}.${found.sha256.slice(0, 16)}.png`, ...found }
          faces.set(faceId, face)
        } else if (face.sha256 !== output.faceSha256) { problems.push(`${what} ${expression}: approved with another ${expression} face`); continue }
        if (position.x < 0 || position.y < 0 || position.x + face.width > size.width || position.y + face.height > size.height) { problems.push(`${what} ${expression}: the face falls outside the crop`); continue }
        const rgbaHash = universe === 'cyberpunk' ? text(output.rgbaSha256) : null
        const approvedSha256 = text(output.sha256) ?? rgbaHash
        if (universe === 'cyberpunk' && (!approvedSha256 || !/^[a-f0-9]{64}$/.test(approvedSha256))) {
          problems.push(`${what} ${expression}: no approved composite hash`)
          continue
        }
        states.push({ character, outfit, expression, base: id, face: faceId, at: position, approvedSha256,
          ...(output.delivery === 'tile' ? { delivery: 'tile' as const } : {}),
          ...(!text(output.sha256) && rgbaHash ? { approvedHashKind: 'rgba' as const } : {}) })
      }
    }
  }

  // The shared collection: its approval record gates every state.
  if (shared) {
    const entries = (Array.isArray(approval.assets) ? (approval.assets as unknown[]) : []).filter(object)
    if ((approval.status !== 'approved' || approval.by !== 'owner') && entries.some((e) => typeof e.character !== 'string' || wanted(e.character))) problems.push('approval.json doesn’t record the owner’s approval')
    ingest({ label: 'the manifest', manifest, entries, locate: (rel) => { const f = inside(dir, rel); return f ? { abs: join(dir, f), file: f } : null } })
  }
  // Each character's own collection: her manifest's approval, her crops the owner approved, and her approved states.
  for (const study of studies) {
    const own = object(study.manifest.approval) ? study.manifest.approval : {}
    const names = object(study.manifest.characterNames) ? Object.keys(study.manifest.characterNames) : []
    if (![study.key, ...names].some(wanted)) continue
    if (own.status !== 'approved' || own.by !== 'owner') { problems.push(`${study.key}: her manifest doesn’t record the owner’s approval`); continue }
    const on = text(own.on) ?? text(own.date)
    if (on) dates.push(on)
    ingest({
      label: `${study.key}'s manifest`, manifest: study.manifest,
      entries: (study.manifest.assets as unknown[]).filter(object).map((a) => ({
        character: a.character, outfit: a.outfit, baseSha256: a.neutralOwnerApproved === true ? a.baseSha256 : null, commandFrame: a.commandFrame,
        outputs: (Array.isArray(a.outputs) ? (a.outputs as unknown[]) : []).filter(object).filter((o) => o.ownerApproved === true),
      })),
      locate: (rel) => { const abs = studyFile(study, rel); return abs ? { abs, file: slashed(relative(dir, abs)) } : null },
    })
  }
  if (bases.length === 0) problems.push('no approved crop')
  // In the collections' order: character, outfit, expression.
  const rank = (list: string[], v: string) => { const i = list.indexOf(v); return i === -1 ? Infinity : i }
  const order = characters.map((c) => c.id)
  states.sort((a, b) => rank(order, a.character) - rank(order, b.character) || rank(outfits, a.outfit) - rank(outfits, b.outfit) || rank(expressions, a.expression) - rank(expressions, b.expression))
  bases.sort((a, b) => rank(order, a.character) - rank(order, b.character) || rank(outfits, a.outfit) - rank(outfits, b.outfit))
  const faceList = [...faces.values()].sort((a, b) => rank(order, a.character) - rank(order, b.character) || rank(expressions, a.expression) - rank(expressions, b.expression))
  return {
    universe, revision: typeof manifest.revision === 'number' ? manifest.revision : null, approvedOn: text(approval.date) ?? (dates.sort().at(-1) ?? null),
    characters, outfits, expressions,
    size: size ?? { width: 0, height: 0 }, faceSize: faceSize ?? { width: 0, height: 0 }, bases, faces: faceList, portraits, states, problems,
  }
}

export function parsePortraitIndex(source: string | null, universe: string): PortraitIndex | null {
  if (source === null) return null
  const value = JSON.parse(source) as unknown
  if (!object(value) || value.kind !== 'universe-portraits' || value.universe !== universe || !Array.isArray(value.bases) || !Array.isArray(value.faces) ||
    (value.portraits !== undefined && !Array.isArray(value.portraits)) || !Array.isArray(value.states)) {
    throw new Error(`The bucket's ${PORTRAITS_INDEX} isn't the ${universe} universe's portraits index.`)
  }
  return value as unknown as PortraitIndex
}

const strip = <T extends { file: string }>({ file: _, ...rest }: T): Omit<T, 'file'> => rest
export interface PortraitPlan {
  index: PortraitIndex
  upload: (PortraitSet['bases'][number] | PortraitSet['faces'][number] | PortraitSet['portraits'][number])[]
  unchanged: number
  same: boolean
  /** Characters of the bucket's recipe this push leaves as they are: not read here (not on this machine, or not named). */
  kept: string[]
}
/** Why the read characters can't join the bucket's recipe beside the ones it keeps: they'd need another crop or face size. */
export function sizeConflict(set: PortraitSet, remote: PortraitIndex | null): string | null {
  const ours = new Set(set.characters.map((c) => c.id))
  if (!remote || !remote.characters.some((c) => !ours.has(c.id))) return null
  const same = (a: { width: number; height: number }, b: { width: number; height: number }) => a.width === b.width && a.height === b.height
  if (set.bases.length && !same(set.size, remote.size)) return `the crops are ${set.size.width}×${set.size.height}, the published ones ${remote.size.width}×${remote.size.height}`
  if (set.faces.length && !same(set.faceSize, remote.faceSize)) return `the faces are ${set.faceSize.width}×${set.faceSize.height}, the published ones ${remote.faceSize.width}×${remote.faceSize.height}`
  return null
}
/**
 * What a push sends: every piece the bucket doesn't hold yet, then the recipe: the read characters as they are here, and
 * every other character of the bucket's recipe exactly as it was (P189), in the bucket's order with new ones after.
 */
export function planPortraits(set: PortraitSet, remote: PortraitIndex | null, now: string, retiredPieces = emptyDerivedRetirements.expressions): PortraitPlan {
  const prior = remote
  set = retirePortraitPieces(set, retiredPieces)
  remote = remote && retirePortraitPieces(remote, retiredPieces)
  const there = new Set([...(remote?.bases ?? []), ...(remote?.faces ?? []), ...(remote?.portraits ?? [])].map((p) => `${p.path}:${p.sha256}`))
  const retired = ({ outfit }: { outfit: string }) => retiredWardrobePortrait(set.universe, outfit)
  const retiredFaces = new Set([...(remote?.states ?? []), ...set.states].filter(retired).map((state) => state.face))
  const currentPortrait = (piece: { outfit: string; sha256: string }) => !retired(piece) && !retiredPieces.has(piece.sha256)
  const pieces = [...set.bases.filter((base) => !retired(base)), ...set.faces, ...set.portraits.filter(currentPortrait)]
  const upload = pieces.filter((p) => !there.has(`${p.path}:${p.sha256}`))
  const ours = new Set(set.characters.map((c) => c.id)), theirs = <T extends { character: string }>(list: T[] = []) => list.filter((p) => !ours.has(p.character))
  const characters = [...(remote?.characters ?? []).map((c) => set.characters.find((s) => s.id === c.id) ?? c), ...set.characters.filter((c) => !remote?.characters.some((r) => r.id === c.id))]
  const outfits = (remote?.outfits ?? []).filter((outfit) => !retired({ outfit })), expressions = [...(remote?.expressions ?? [])]
  for (const outfit of set.outfits) if (!retired({ outfit }) && !outfits.includes(outfit)) outfits.push(outfit)
  for (const e of set.expressions) if (!expressions.includes(e)) expressions.push(e)
  const rank = (list: string[], v: string) => { const i = list.indexOf(v); return i === -1 ? Infinity : i }
  const who = characters.map((c) => c.id)
  const byCharacter = (a: { character: string }, b: { character: string }) => rank(who, a.character) - rank(who, b.character)
  const bases = [...theirs(remote?.bases), ...set.bases.map(strip)].filter((base) => !retired(base))
    .sort((a, b) => byCharacter(a, b) || rank(outfits, a.outfit) - rank(outfits, b.outfit))
  const states = [...theirs(remote?.states), ...set.states].filter((state) => !retired(state))
    .sort((a, b) => byCharacter(a, b) || rank(outfits, a.outfit) - rank(outfits, b.outfit) || rank(expressions, a.expression) - rank(expressions, b.expression))
  const usedFaces = new Set(states.map((state) => state.face))
  const faces = [...theirs(remote?.faces), ...set.faces.map(strip)].filter((face) => !retiredFaces.has(face.id) || usedFaces.has(face.id))
    .sort((a, b) => byCharacter(a, b) || rank(expressions, a.expression) - rank(expressions, b.expression))
  const portraits = [...theirs(remote?.portraits), ...set.portraits.map(strip)].filter(currentPortrait)
    .sort((a, b) => byCharacter(a, b) || rank(outfits, a.outfit) - rank(outfits, b.outfit) || rank(expressions, a.expression) - rank(expressions, b.expression))
  const kept = (remote?.characters ?? []).filter((c) => !ours.has(c.id)).map((c) => c.id)
  const later = (a: string | null, b: string | null | undefined) => (a && b ? (a > b ? a : b) : a ?? b ?? null)
  const body = {
    universe: set.universe, revision: newest(set.revision, remote?.revision), approvedOn: kept.length ? later(set.approvedOn, remote?.approvedOn) : set.approvedOn,
    size: set.bases.length || !remote ? set.size : remote.size, faceSize: set.faces.length || !remote ? set.faceSize : remote.faceSize, blend: BLEND,
    characters, outfits, expressions, bases, faces, ...(portraits.length ? { portraits } : {}), states,
  }
  // The bucket's index without its own stamps, in the same key order, so equal collections give equal text.
  const same = prior !== null && JSON.stringify(body) === JSON.stringify({
    universe: prior.universe, revision: prior.revision, approvedOn: prior.approvedOn, size: prior.size, faceSize: prior.faceSize, blend: prior.blend,
    characters: prior.characters, outfits: prior.outfits, expressions: prior.expressions, bases: prior.bases, faces: prior.faces,
    ...(prior.portraits?.length ? { portraits: prior.portraits } : {}), states: prior.states,
  })
  return {
    index: { schemaVersion: 1, kind: 'universe-portraits', ...body, publishedAt: same && prior ? prior.publishedAt : now } as PortraitIndex,
    upload, unchanged: pieces.length - upload.length, same, kept,
  }
}

// --- the published flag, beside the portraits' manifest

export interface PortraitPublication {
  schemaVersion: 1
  kind: 'universe-portraits-publication'
  universe: string
  destination: string
  checkedAt: string
  /** `published`: the bucket's index is this collection; `changed`: it is an older one; `unpublished`; `refused`. */
  state: 'published' | 'changed' | 'unpublished' | 'refused'
  publishedAt: string | null
  states: number
  bases: number
  faces: number
  /** Uma Character Art shows the pieces on each Uma's page; the games compose the states. */
  composedBy: 'the games'
  /** Each character's share, by key, for her own album's line (P174), with her own flag (P189). */
  characters?: Record<string, { states: number; bases: number; faces: number; state?: PortraitPublication['state']; publishedAt?: string | null; note?: string | null }>
  note: string | null
}
export function portraitPublicationOf(set: PortraitSet, remote: PortraitIndex | null, now: string, bucket = BUCKET): PortraitPublication {
  const conflict = sizeConflict(set, remote), problems = conflict ? [...set.problems, conflict] : set.problems
  const plan = problems.length ? null : planPortraits(set, remote, now)
  const state: PortraitPublication['state'] = problems.length ? 'refused' : !remote ? 'unpublished' : plan!.same && plan!.upload.length === 0 ? 'published' : 'changed'
  // Her own flag: her pieces and states here against hers in the bucket's recipe, whatever the order.
  const hers = (c: string, list: { character: string }[]) => list.filter((p) => p.character === c).map((p) => JSON.stringify(p)).sort()
  const own = (c: string): PortraitPublication['state'] => {
    if (problems.length) return 'refused'
    if (!remote || !remote.bases.some((b) => b.character === c)) return 'unpublished'
    const local = [hers(c, set.bases.map(strip)), hers(c, set.faces.map(strip)), hers(c, set.portraits.map(strip)), hers(c, set.states)]
    return JSON.stringify(local) === JSON.stringify([hers(c, remote.bases), hers(c, remote.faces), hers(c, remote.portraits ?? []), hers(c, remote.states)]) ? 'published' : 'changed'
  }
  return {
    schemaVersion: 1, kind: 'universe-portraits-publication', universe: set.universe, destination: `gs://${bucket}/art/universes/${set.universe}/portraits/`,
    checkedAt: now, state, publishedAt: remote?.publishedAt ?? null, states: set.states.length, bases: set.bases.length, faces: set.faces.length, composedBy: 'the games',
    characters: Object.fromEntries(set.characters.map((c) => {
      const mine = own(c.id)
      return [c.id, {
        states: set.states.filter((s) => s.character === c.id).length, bases: set.bases.filter((b) => b.character === c.id).length, faces: set.faces.filter((f) => f.character === c.id).length,
        state: mine, publishedAt: mine === 'published' || mine === 'changed' ? remote?.publishedAt ?? null : null,
        note: mine === 'refused' ? refusal(problems) : mine === 'changed' ? CHANGED : null,
      }]
    })),
    note: state === 'refused' ? refusal(problems) : state === 'changed' ? CHANGED : null,
  }
}

const CHANGED = 'The approved collection changed since it was published; a push sends the new pieces.'
const refusal = (problems: string[]) => `Can’t publish: ${problems.slice(0, 5).join('; ')}${problems.length > 5 ? `; and ${problems.length - 5} more` : ''}.`

/**
 * Writes the record and its script beside the portraits' manifest, and the galleries' tags. Says which files changed.
 * The shared record is the whole collection's, so a push of some characters (`whole: false`) or a universe with no shared
 * folder writes only the characters' own records.
 */
export function writePortraitFlags(dir: string, publication: PortraitPublication, whole = true): string[] {
  const changed: string[] = []
  const recordFile = join(dir, RECORD)
  const before = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, 'utf8')) as PortraitPublication : null
  const record = before && JSON.stringify({ ...before, checkedAt: '' }) === JSON.stringify({ ...publication, checkedAt: '' }) ? before : publication
  if (whole && hasShared(dir)) {
    if (write(recordFile, encode(record))) changed.push(RECORD)
    if (write(join(dir, RECORD_SCRIPT), `// Written by pnpm art:push --portraits and pnpm art:status from ${RECORD}; the galleries read it.\nwindow.UMA_PORTRAIT_PUBLICATION = ${JSON.stringify(record, null, 2)};\n`)) changed.push(RECORD_SCRIPT)
  }
  // Each character collection keeps her share beside her active study, for her album's line (P174).
  for (const study of characterStudies(resolve(dir, '..'))) {
    const mine = record.characters?.[study.key]
    if (!mine) continue
    const { characters: _, ...rest } = record
    const target = join(study.folder, PORTRAIT_RECORD), at = slashed(relative(dir, study.folder))
    if (write(target, encode(stable(target, { ...rest, ...mine })))) changed.push(`${at}/${PORTRAIT_RECORD}`)
    if (writeStudyScript(study.folder)) changed.push(`${at}/${RECORD_SCRIPT}`)
  }
  return [...changed, ...tagGalleries(resolve(dir, '..'), 'dialogue-portraits')]
}

// --- the push

export interface PortraitPushResult { universe: string; uploaded: string[]; unchanged: number; states: number; indexed: boolean; kept: string[]; publication: PortraitPublication; flagged: string[] }
/**
 * `pnpm art:push <universe> --portraits`: sends every approved crop and face the bucket doesn't hold yet (byte for byte,
 * under hash names), reads each back by size and MD5, then writes the index last under a generation check and flags the
 * collection as published. A collection with any problem sends nothing.
 */
export function pushPortraits(universe: string, dir: string, mirrorDir: string, remote: Remote, now: string, options: { dryRun?: boolean; only?: readonly string[]; retiredPieces?: ReadonlySet<string>;
    eligibleCharacter?: (name: string) => boolean } = {}): PortraitPushResult {
  const only = options.only ?? []
  const retiredPieces = options.retiredPieces ?? emptyDerivedRetirements.expressions
  const loaded = readPortraits(universe, dir, only)
  // A name that matches no character read here is a typo: say so before anything moves.
  const unknown = only.filter((name) => !loaded.characters.some((c) => c.id === name))
  if (unknown.length) throw new Error(`${universe}: --only names no character with dialogue portraits here: ${unknown.join(', ')}.`)
  const eligible = options.eligibleCharacter
  const local = eligible ? loaded.characters.filter(c => eligible(c.id) || eligible(c.name)) : loaded.characters
  const eligibleIds = new Set(local.map(c => c.id))
  const set = retirePortraitPieces({
    ...loaded, characters: local, bases: loaded.bases.filter(x => eligibleIds.has(x.character)),
    faces: loaded.faces.filter(x => eligibleIds.has(x.character)),
    portraits: loaded.portraits.filter(x => eligibleIds.has(x.character)),
    states: loaded.states.filter(x => eligibleIds.has(x.character)),
  }, retiredPieces)
  const there = remote.read(PORTRAITS_INDEX)
  const before = parsePortraitIndex(there?.text ?? null, universe)
  const conflict = sizeConflict(set, before && retirePortraitPieces(before, retiredPieces)), problems = conflict ? [...set.problems, conflict] : set.problems
  if (problems.length) {
    const shown = problems.slice(0, 8).join('\n  ')
    throw new Error(`${universe}: the dialogue portraits can't be published, nothing was sent:\n  ${shown}${problems.length > 8 ? `\n  … and ${problems.length - 8} more` : ''}`)
  }
  const plan = planPortraits(set, before, now, retiredPieces)
  const result: PortraitPushResult = {
    universe, uploaded: plan.upload.map((p) => p.id), unchanged: plan.unchanged, states: set.states.length, indexed: !plan.same, kept: plan.kept,
    publication: portraitPublicationOf(set, options.dryRun ? before : plan.index, now), flagged: [],
  }
  if (options.dryRun) return result
  const home = join(mirrorDir, 'universes', universe)
  const pieces = [...set.bases, ...set.faces, ...set.portraits]
  for (const p of pieces) {
    const to = join(home, 'portraits', p.path)
    if (existsSync(to) && sha256(readFileSync(to)) === p.sha256) continue
    mkdirSync(dirname(to), { recursive: true })
    copyFileSync(join(dir, p.file), to)
  }
  result.uploaded = uploadMissingMedia(remote, home, plan.upload.map(piece => ({ id: piece.id, path: 'portraits/' + piece.path })))
  const inBucket = new Map(remote.list(pieces.map(piece => `portraits/${piece.path}`)).map((f) => [f.path, f]))
  for (const p of pieces) {
    const file = inBucket.get(`portraits/${p.path}`)
    if (!file) throw new Error(`${universe}: portraits/${p.path} isn't in the bucket after the upload. The index wasn't written; run the push again.`)
    if (file.bytes !== p.bytes || file.md5 !== md5(readFileSync(join(dir, p.file)))) throw new Error(`${universe}: the bucket's portraits/${p.path} isn't the approved PNG. The index wasn't written.`)
  }
  const indexFile = join(home, PORTRAITS_INDEX)
  write(indexFile, encode(plan.index))
  if (!plan.same && !remote.uploadFile(indexFile, PORTRAITS_INDEX, there?.generation ?? '0')) throw new Error(`${universe}: the portraits index changed in the bucket while pushing. Run it again.`)
  result.flagged = writePortraitFlags(dir, result.publication, only.length === 0)
  return result
}

/** `pnpm art:status`: the portraits' flag against the bucket as it is now. Publishes nothing. */
export function portraitStatus(universe: string, dir: string, remote: Remote, now: string): { publication: PortraitPublication; flagged: string[] } {
  const publication = portraitPublicationOf(readPortraits(universe, dir), parsePortraitIndex(remote.read(PORTRAITS_INDEX)?.text ?? null, universe), now)
  return { publication, flagged: writePortraitFlags(dir, publication) }
}
