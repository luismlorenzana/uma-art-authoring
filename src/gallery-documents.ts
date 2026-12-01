import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ownerPrivatePath } from './owner-private-boundary.js'

let cacheDirectory: string | undefined
const recent = new Map<string, { revision: string; value: unknown }>()

export function configureGalleryDocuments(directory: string | undefined) {
  cacheDirectory = directory && !ownerPrivatePath(directory) ? directory : undefined
  recent.clear()
}

function normalPath(file: string): string | undefined {
  if (ownerPrivatePath(file)) return undefined
  try {
    const path = realpathSync(file)
    return ownerPrivatePath(path) ? undefined : path
  } catch { return undefined }
}

const parse = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))

export function galleryDocument(file: string): unknown {
  return cachedGalleryFile(file, 'json', parse)
}

export function cachedGalleryFile<T>(file: string, format: string, read: (file: string) => T): T | undefined {
  const key = format === 'json' ? file : format + '\0' + file
  const actual = normalPath(file)
  const stat = actual ? statSync(actual, { throwIfNoEntry: false }) : undefined
  if (!actual || !stat?.isFile()) {
    recent.delete(key)
    return undefined
  }
  if (!cacheDirectory) return read(actual)
  const revision = [stat.dev, stat.ino, stat.mtimeMs, stat.ctimeMs, stat.size].join('/')
  const cached = recent.get(key)
  if (cached?.revision === revision) return cached.value as T

  const snapshot = join(cacheDirectory, createHash('sha256').update(key).digest('hex') + '.json')
  let value: T | undefined
  try {
    const cachedSnapshot = normalPath(snapshot)
    const stored = cachedSnapshot ? parse(cachedSnapshot) as { revision?: string; value?: T } : undefined
    if (stored?.revision === revision) value = stored.value
  } catch { /* The gallery can build a new snapshot after an interrupted cache write. */ }
  if (value === undefined) {
    value = read(actual)
    try {
      mkdirSync(cacheDirectory, { recursive: true })
      if (normalPath(cacheDirectory) && !lstatSync(snapshot, { throwIfNoEntry: false })?.isSymbolicLink()) {
        writeFileSync(snapshot, JSON.stringify({ revision, value }))
      }
    } catch { /* A read-only cache directory does not prevent rendering. */ }
  }
  if (recent.size >= 256) recent.delete(recent.keys().next().value!)
  recent.set(key, { revision, value })
  return value
}
