import { existsSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, join, relative, sep } from 'node:path'
import { albumIndexFile, isSafeAlbumFolder, safeAlbumId } from './ranker-album-data.js'
import { findApprovedQuestBase, type QuestBaseRole } from './quest-authoring.js'
import { normalSourceFile, row } from './private-art.js'
import { ownerPrivatePath } from './owner-private-boundary.js'

type Metadata = Record<string, unknown>
const roles = {
  characters: 'uma', bosses: 'human', lieutenants: 'elf',
} as const satisfies Record<string, QuestBaseRole>
type Album = keyof typeof roles
const albums = Object.keys(roles) as Album[]
const records = (value: unknown) => Array.isArray(value) ? value.map(row) : []

interface Change { before: string; after: string }

function readDocument(root: string, path: string, optional = false) {
  if (ownerPrivatePath(path)) throw new Error('Only normal authoring metadata can be read.')
  if (optional && !existsSync(path)) return {}
  const raw = readFileSync(normalSourceFile(root, path), 'utf8')
  return row(JSON.parse(raw.replace(/^\uFEFF/, '')))
}

function members(root: string) {
  const index = readDocument(root, join(root, 'cast', albumIndexFile))
  if (index.kind !== 'ranker-albums' || index.schemaVersion !== 1) throw new Error('Prepare the ranked albums before syncing Quest bases.')
  const lists = row(index.albums)
  return Object.fromEntries(albums.map(album => {
    const people = new Map<string, string>()
    for (const entry of records(lists[album])) {
      if (!safeAlbumId(entry.identity) || !isSafeAlbumFolder(entry.folder, album) || people.has(entry.identity)) {
        throw new Error('The ranked album contains an unsafe folder or duplicate identity.')
      }
      people.set(entry.identity, String(entry.folder))
    }
    if (!people.size) throw new Error('The ranked album is empty.')
    return [album, people]
  })) as Record<Album, Map<string, string>>
}

/** Refresh approved Cyberpunk reference links by identity. Quest artwork stays in its existing studies. */
export function syncQuestBases({ work, dryRun = false, check = false }: { work: string; dryRun?: boolean; check?: boolean }) {
  work = realpathSync(work)
  const quest = join(work, 'high-fantasy'), cyberpunk = join(work, 'cyberpunk')
  const targets = members(quest), sources = members(cyberpunk)
  const sourceDocs = new Map<string, Metadata>()
  const sourceDoc = (path: string) => {
    const cached = sourceDocs.get(path)
    if (cached) return cached
    const content = readDocument(cyberpunk, path, true)
    sourceDocs.set(path, content)
    return content
  }
  const changes = new Map<string, Change>()
  const byAlbum = albums.map(album => {
    const counts = { album, total: targets[album].size, linked: 0, added: 0, refreshed: 0, pending: 0 }
    for (const [id, folder] of targets[album]) {
      const source = sources[album].get(id)
      if (!source) { counts.pending++; continue }
      const sourceFolder = join(cyberpunk, source)
      const sourceRecord = sourceDoc(join(sourceFolder, 'character.json'))
      if (sourceRecord.id !== id || typeof sourceRecord.name !== 'string') throw new Error('Cyberpunk identity does not match its ranked album.')
      const base = findApprovedQuestBase(work, 'cyberpunk', roles[album], id, sourceRecord.name, sourceFolder, sourceDoc)
      if (!base) { counts.pending++; continue }
      const file = normalSourceFile(quest, join(quest, folder, 'character.json'))
      const before = readFileSync(file, 'utf8'), character = row(JSON.parse(before.replace(/^\uFEFF/, '')))
      if (character.id !== id) throw new Error('Quest identity does not match its ranked album.')
      const ref = {
        kind: 'art', file: relative(dirname(file), base.file).split(sep).join('/'), sha256: base.sha256,
        width: base.width, height: base.height, sourceUniverse: 'cyberpunk', sourceAssetId: base.id,
      }
      const prior = records(character.references).filter(item => item.file !== ref.file || item.sha256 !== ref.sha256)
        .map(item => item.kind === 'art' ? { ...item, kind: 'legacy-art' } : item)
      const next = {
        ...character, references: [ref, ...prior],
        authoringBase: { universe: 'cyberpunk', actorId: id, imageId: base.id, sha256: base.sha256 },
      }
      const after = JSON.stringify(next, null, 2) + '\n'
      counts.linked++
      if (JSON.stringify(character) === JSON.stringify(next)) continue
      if (character.authoringBase) counts.refreshed++
      else counts.added++
      changes.set(file, { before, after })
    }
    return counts
  })
  if (check && changes.size) throw new Error(`Quest bases need ${changes.size} reference updates.`)
  if (!dryRun && !check) {
    for (const [file, change] of changes) {
      if (readFileSync(file, 'utf8') !== change.before) throw new Error('A Quest character record changed during preparation. Run the sync again.')
    }
    for (const [file, change] of changes) {
      const temp = file + '.' + randomUUID() + '.tmp'
      try {
        writeFileSync(temp, change.after, { flag: 'wx' })
        if (readFileSync(file, 'utf8') !== change.before) throw new Error('A Quest character record changed during sync. Run the sync again.')
        renameSync(temp, file)
      } finally {
        rmSync(temp, { force: true })
      }
    }
  }
  return { byAlbum, changedFiles: changes.size, copiedImages: 0 }
}
