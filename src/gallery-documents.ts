import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

let cacheDirectory: string | undefined
const recent = new Map<string, { revision: string; value: unknown }>()

export function configureGalleryDocuments(directory: string | undefined) {
  cacheDirectory = directory
  recent.clear()
}

const parse = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))

export function galleryDocument(file: string): unknown {
  return cachedGalleryFile(file, 'json', parse)
}

export function cachedGalleryFile<T>(file: string, format: string, read: (file: string) => T): T | undefined {
  if (!cacheDirectory) return read(file)
  const key = format === 'json' ? file : format + '\0' + file
  const stat = statSync(file, { throwIfNoEntry: false })
  if (!stat?.isFile()) {
    recent.delete(key)
    return undefined
  }
  const revision = [stat.dev, stat.ino, stat.mtimeMs, stat.ctimeMs, stat.size].join('/')
  const cached = recent.get(key)
  if (cached?.revision === revision) return cached.value as T

  const snapshot = join(cacheDirectory, createHash('sha256').update(key).digest('hex') + '.json')
  let value: T | undefined
  try {
    const stored = parse(snapshot) as { revision?: string; value?: T }
    if (stored.revision === revision) value = stored.value
  } catch { /* The gallery can build a new snapshot after an interrupted cache write. */ }
  if (value === undefined) {
    value = read(file)
    try {
      mkdirSync(cacheDirectory, { recursive: true })
      writeFileSync(snapshot, JSON.stringify({ revision, value }))
    } catch { /* A read-only cache directory does not prevent rendering. */ }
  }
  if (recent.size >= 256) recent.delete(recent.keys().next().value!)
  recent.set(key, { revision, value })
  return value
}
