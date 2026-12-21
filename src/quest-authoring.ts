import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { jsonFile, normalSourceFile, row } from './private-art.js'
import { albumIndexPath, normalizeAlbumIndex, isSafeAlbumFolder, lieutenantAlbums, lieutenantRoutes, safeAlbumId } from './ranker-album-data.js'

export interface QuestRelation {
  uma: { id: string; key: string; name: string }
  human: { id: string; name: string }
  elves: { id: string; name: string }[]
}
export interface QuestRelationships {
  schemaVersion: 1
  kind: 'quest-authoring-relationships'
  sourceUniverse: string
  groups: QuestRelation[]
}
export interface QuestLink { type: 'characters' | 'bosses' | 'lieutenants'; id: string; name: string; label: string }
const array = (value: unknown): Record<string, unknown>[] => Array.isArray(value) ? value.map(row) : []
const text = (value: unknown): string => typeof value === 'string' ? value : ''
const slug = (value: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
const optional = (file: string) => existsSync(file) ? row(jsonFile(file)) : {}

export function questLieutenantSpecies(root: string) {
  const path = albumIndexPath(root)
  const index = existsSync(path) ? normalizeAlbumIndex(row(jsonFile(normalSourceFile(root, path)))) : {}
  const species = new Map<string, string>()
  if (index.kind !== 'ranker-albums' || index.schemaVersion !== 1) return species
  const albums = row(index.albums)
  for (const type of lieutenantRoutes) {
    for (const member of array(albums[type])) {
      if (!safeAlbumId(member.identity) || !isSafeAlbumFolder(member.folder, type, member.identity) || species.has(member.identity)) {
        throw new Error('Invalid or duplicate ranked Quest lieutenant identity.')
      }
      species.set(member.identity, lieutenantAlbums[type].lane)
    }
  }
  return species
}

/** Only the technical relationship file is read; no story, generation prompt or private variant is involved. */
export function questLinks(root: string, type: string, id: string, document?: unknown): QuestLink[] {
  const doc = document === undefined ? optional(join(root, 'cast', 'relationships.json')) : row(document)
  if (doc.kind !== 'quest-authoring-relationships' || doc.schemaVersion !== 1) return []
  for (const group of array(doc.groups)) {
    const uma = row(group.uma), human = row(group.human), elves = array(group.elves)
    const own = type === 'characters' ? uma.key === id : type === 'bosses' ? human.id === id : elves.some(elf => elf.id === id)
    if (!own) continue
    const candidates = [
      { type: 'characters' as const, id: text(uma.key), name: text(uma.name), label: 'Uma' },
      { type: 'bosses' as const, id: text(human.id), name: text(human.name), label: 'Human' },
      ...elves.map(elf => ({ type: 'lieutenants' as const, id: text(elf.id), name: text(elf.name), label: 'Elf' })),
    ]
    return candidates.filter(link => slug(link.id) && link.name && !(link.type === type && link.id === id))
  }
  return []
}
