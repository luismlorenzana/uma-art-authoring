
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { extname, isAbsolute, join, relative, resolve } from 'node:path'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { digest, inside, jsonFile, normalSourceFile } from './private-art.js'
import { safeAlbumId } from './ranker-album-data.js'

type Row = Record<string, unknown>
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const text = (value: unknown) => typeof value === 'string' ? value : ''
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map(row) : []
const image = /\.(?:png|webp|jpe?g|avif)$/i
const cyberpunk = /(?:^|[\\/])(?:uma-)?cyberpunk(?:[\\/]|$)/i
const artPath = /^(?:art\/outfit-(?:renders|faces)\/[0-9]+\.[a-f0-9]+\.webp|assets\/enemies\/[a-z0-9.-]+\.(?:png|webp|jpe?g))$/
export type OriginalReferenceKind = 'art' | 'face'
export interface ReferencePick { id: string; outfitId: number | null; art: string; face: string }
type PutImage = (file: string, bytes: Buffer) => void

export function crossWorldReference(value: Row) {
  return [value.source, value.sourceUniverse, value.universe, value.kind].some(field => /cyberpunk/i.test(text(field))) ||
    cyberpunk.test(text(value.file))
}

/** Original references in Farm and Quest must physically belong to the current world. */
export function localReference(world: string, folder: string, ref: Row): string | undefined {
  const file = text(ref.file)
  if (crossWorldReference(ref) || !image.test(file) || isAbsolute(file) || file.includes(':') || ownerPrivatePath(file)) return
  const path = resolve(folder, file)
  if (!inside(world, path) || !existsSync(path)) return
  const resolved = realpathSync(path)
  if (cyberpunk.test(relative(world, resolved)) || ownerPrivatePath(resolved) || !inside(realpathSync(world), resolved)) return
  return normalSourceFile(world, path)
}

export function originalReferenceLibrary(ranker: string, masterRoots: string[]) {
  const masters = masterRoots.map(path => {
    const manifestFile = join(path, 'manifest.json')
    if (!existsSync(manifestFile)) return
    const manifest = row(jsonFile(normalSourceFile(path, manifestFile)))
    const index = typeof manifest.art === 'string'
      ? row(jsonFile(normalSourceFile(path, manifest.art))) : row(manifest.art)
    return { path, images: row(index.images), hashes: new Map(rows(manifest.files).map(file => [file.path, file.sha256])) }
  }).filter(master => master !== undefined)
  const load = (root: string, candidate: string, expected?: unknown) => {
    if (!artPath.test(candidate) || !existsSync(join(root, candidate))) return
    const path = normalSourceFile(root, candidate), bytes = readFileSync(path), sha256 = digest(bytes)
    const prefix = /\.([a-f0-9]{8,64})\.webp$/.exec(candidate)?.[1]
    if (typeof expected === 'string' ? expected !== sha256 : !prefix || !sha256.startsWith(prefix)) {
      throw new Error('An original Ranker reference differs from its pinned checksum.')
    }
    return { path, bytes, sha256 }
  }
  return (kind: OriginalReferenceKind, pick: ReferencePick) => {
    if (pick.outfitId) {
      for (const master of masters) {
        const family = kind === 'art' ? 'outfit-renders' : 'outfit-faces'
        const file = text(row(row(master.images[family])[String(pick.outfitId)]).path)
        const result = load(master.path, file, master.hashes.get(file))
        if (result) return result
      }
      return
    }
    return load(ranker, pick[kind])
  }
}

export function originalReferences(options: {
  root: string; folder: string; current: unknown; pick?: ReferencePick; refreshBody?: boolean
  library: ReturnType<typeof originalReferenceLibrary>; putImage: PutImage
}) {
  const { root, folder, pick, library, putImage } = options
  const current = rows(options.current).filter(ref => !crossWorldReference(ref))
  const prior = current.flatMap(ref => {
    const path = localReference(root, folder, ref)
    return path ? [{ ref, path }] : []
  })
  const original = (kind: OriginalReferenceKind) => {
    const source = pick && library(kind, pick)
    const candidate = prior.find(({ ref }) => ref.kind === kind ||
      (kind === 'art' && (ref.kind === 'legacy-art' || ref.kind === 'original-art')) ||
      (kind === 'face' && (ref.kind === 'profile' || ref.kind === 'original-profile')))
    if (candidate && !(source && (kind === 'face' || options.refreshBody))) {
      const bytes = readFileSync(candidate.path), sha256 = digest(bytes)
      if (candidate.ref.sha256 && candidate.ref.sha256 !== sha256) throw new Error('An existing original reference differs from its checksum.')
      return { ...candidate.ref, kind, file: text(candidate.ref.file), sha256, bytes: bytes.length }
    }
    if (!source || !pick || !safeAlbumId(pick.id)) return
    const { sha256, bytes, path } = source
    const file = 'references/ranker-' + pick.id + (kind === 'face' ? '-face-' : '-') +
      sha256.slice(0, 12) + extname(path).toLowerCase()
    putImage(join(folder, file), bytes)
    return { kind, file, sha256, bytes: bytes.length, source: 'ranker' }
  }
  const body = original('art'), face = original('face')
  const additional = current.filter(ref => !['art', 'face', 'profile', 'legacy-art', 'original-art', 'original-profile'].includes(text(ref.kind)) &&
    (!ref.file || localReference(root, folder, ref)))
  return { body, face, references: [body, face, ...additional].filter(ref => ref !== undefined) }
}
