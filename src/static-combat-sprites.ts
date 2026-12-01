import { createHash } from 'node:crypto'
import { readFileSync, realpathSync, statSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { contained, fileFor } from './gallery-lib.js'
import { cachedGalleryFile, galleryDocument } from './gallery-documents.js'
import { QUARTER_VIEWS } from './complete-combat-sprites.js'
import { spriteAlbumFiles } from './sprite-album-files.js'

type Row = Record<string, unknown>
type View = typeof QUARTER_VIEWS[number]
type Rect = [number, number, number, number]
interface StaticCel { page: string; rect: Rect }
export interface StaticSpriteBundle {
  kind: 'complete-character-static-sprite-album'
  character: string; version: string; status: 'approved'
  cell: [number, number]; foot: [number, number]; figureHeight: number; reviewHeight: number
  views: typeof QUARTER_VIEWS
  pages: Record<string, { file: string; sha256: string; bytes: number; width: number; height: number }>
  sets: { id: string; label: string; frames: Record<View, StaticCel> }[]
}
const object = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map(object) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''
const integer = (value: unknown, min: number, max: number): value is number => Number.isInteger(value) && Number(value) >= min && Number(value) <= max
const ownerApproved = (value: unknown) => { const a = object(value); return a.status === 'approved' && a.by === 'owner' }
const digest = (file: string) => cachedGalleryFile(file, 'sha256', f => createHash('sha256').update(readFileSync(f)).digest('hex'))
const labels: Record<string, string> = { base: 'Unarmed base', sword: 'Sword ready', ready: 'Ready', 'wind-up': 'Wind-up', contact: 'Attack contact', recovery: 'Recovery', hurt: 'Hurt', down: 'Down' }
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

/** Read explicitly registered approved static cels. Source paintings are never inferred as frames. */
export function staticSpriteAlbum(work: string, folder: string, character: string) {
  const pointer = fileFor(folder, '/active-study.json')
  if (!pointer) return null
  const selected = text(object(galleryDocument(pointer)).activeVersion)
  if (!/^v\d{3,6}$/.test(selected)) return null
  const manifestFile = fileFor(folder, '/' + selected + '/manifest.json')
  if (!manifestFile) return null
  const manifest = object(galleryDocument(manifestFile))
  if (manifest.staticBundle !== 'bundle.json' || manifest.unitId !== character || object(manifest.review).status !== 'approved') return null
  const bundleFile = fileFor(folder, '/' + selected + '/bundle.json')
  if (!bundleFile || statSync(bundleFile).size > 8 * 1024 * 1024) return null
  const source = object(galleryDocument(bundleFile))
  if (!['whole-character-static-sprite-studies', 'whole-character-static-combat-board'].includes(text(source.kind)) || source.status !== 'approved') return null
  if (source.character !== character || source.version !== selected) throw new Error('Static sprites belong to a different character or revision')
  if (source.animation !== false || source.modularLayers !== false || JSON.stringify(source.views) !== JSON.stringify(QUARTER_VIEWS)) throw new Error('Invalid complete static sprite views')
  const cell = source.cell, foot = source.foot
  if (!Array.isArray(cell) || cell.length !== 2 || !cell.every(n => integer(n, 1, 1024)) || !Array.isArray(foot) || foot.length !== 2 || !integer(foot[0], 0, cell[0]! - 1) || !integer(foot[1], 0, cell[1]! - 1)) throw new Error('Invalid static sprite cell or foot root')
  const dimensions = cell as [number, number], anchor = foot as [number, number]
  const sets: StaticSpriteBundle['sets'] = [], pages: StaticSpriteBundle['pages'] = {}, urls: Record<string, string> = {}, assets = rows(manifest.fullBodyAssets)
  let figureHeight = 0
  for (const set of rows(source.sets)) {
    if (set.status !== 'approved' || set.ownerApproved !== true) continue
    const id = text(set.setId), label = text(set.label) || labels[text(set.pose)] || labels[text(set.family)]
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !label || label.length > 200 || sets.some(s => s.id === id)) continue
    const frames = rows(set.frames)
    if (frames.length !== 4 || new Set(frames.map(f => f.view)).size !== 4 || QUARTER_VIEWS.some(v => !frames.some(f => f.view === v))) throw new Error('Static pose is missing a quarter view')
    // A generic approved image or source sheet cannot approve arbitrary atlas rectangles.
    if (!frames.every(f => assets.some(a => a.nativeCel === f.file && a.nativeCelSha256 === f.sha256 && a.view === f.view && ownerApproved(a.approval)))) continue
    if (!integer(set.bodyNativeHeight, 1, dimensions[1])) throw new Error('Static pose has no standing-body scale')
    if (figureHeight && figureHeight !== set.bodyNativeHeight) throw new Error('Static pose sets use different body scales')
    figureHeight = set.bodyNativeHeight
    const atlasPath = text(set.atlas), atlas = fileFor(folder, '/' + selected + '/' + atlasPath), pin = text(set.atlasSha256)
    if (!atlas || !/^[a-f0-9]{64}$/.test(pin) || digest(atlas) !== pin) throw new Error('Static atlas hash mismatch')
    const bytes = readFileSync(atlas)
    if (bytes.length < 24 || !bytes.subarray(0, 8).equals(pngSignature) || bytes.toString('ascii', 12, 16) !== 'IHDR') throw new Error('Invalid static atlas PNG')
    const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20)
    const mapped = {} as Record<View, StaticCel>
    for (const f of frames) {
      const file = fileFor(folder, '/' + selected + '/' + text(f.file)), rect = object(f.rect), pivot = object(f.pivot)
      if (!file || !/^[a-f0-9]{64}$/.test(text(f.sha256)) || digest(file) !== f.sha256) throw new Error('Static cel hash mismatch')
      const native = readFileSync(file)
      if (native.length < 24 || !native.subarray(0, 8).equals(pngSignature) || native.toString('ascii', 12, 16) !== 'IHDR' || native.readUInt32BE(16) !== dimensions[0] || native.readUInt32BE(20) !== dimensions[1]) throw new Error('Static cel dimensions changed')
      if (rect.width !== dimensions[0] || rect.height !== dimensions[1] || !integer(rect.x, 0, width - dimensions[0]) || !integer(rect.y, 0, height - dimensions[1]) || pivot.x !== anchor[0] || pivot.y !== anchor[1]) throw new Error('Invalid static cel rectangle or pivot')
      mapped[f.view as View] = { page: id, rect: [rect.x, rect.y, dimensions[0], dimensions[1]] }
    }
    pages[id] = { file: atlasPath, sha256: pin, bytes: bytes.length, width, height }
    const workRoot = realpathSync(work)
    if (!contained(workRoot, atlas)) throw new Error('Static texture is outside the Art workspace')
    urls[id] = '/_gallery/media/work/' + relative(workRoot, atlas).split(sep).map(encodeURIComponent).join('/')
    sets.push({ id, label, frames: mapped })
  }
  if (!sets.length) return null
  const bundle: StaticSpriteBundle = { kind: 'complete-character-static-sprite-album', character, version: selected, status: 'approved', cell: dimensions, foot: anchor,
    figureHeight, reviewHeight: figureHeight, views: QUARTER_VIEWS, pages, sets }
  return { bundle, urls, documents: spriteAlbumFiles(work, folder + sep + selected) }
}
