import { ownerPrivatePath } from './owner-private-boundary.js'

export const mainTiers = ['T1', 'T2', 'T3', 'T4', 'T5'] as const
export const lieutenantAlbums = {
  elves: { lane: 'elf', label: 'Elves', singular: 'Elf', duty: 'Lieutenant (Tanks)' },
  tieflings: { lane: 'tiefling', label: 'Tieflings', singular: 'Tiefling', duty: 'Lieutenant (Debuffer)' },
  aasimar: { lane: 'aasimar', label: 'Aasimar', singular: 'Aasimar', duty: 'Lieutenant (Medic)' },
} as const
export type LieutenantAlbum = keyof typeof lieutenantAlbums
export const isLieutenantAlbum = (key: string): key is LieutenantAlbum => Object.hasOwn(lieutenantAlbums, key)
export const lieutenantRoutes = Object.keys(lieutenantAlbums) as LieutenantAlbum[]
export type RankedAlbum = 'characters' | 'bosses' | LieutenantAlbum
export const rankedAlbums = ['characters', 'bosses', ...lieutenantRoutes] as const
export type RankedLink = { type: RankedAlbum; id: string; name: string; label: string }
export interface AlbumMember {
  identity: string
  key: string
  name: string
  folder: string
  tier: string
  spot?: number
  rankerReference?: string
  opponent?: string
  links?: RankedLink[]
}
export interface RankerAlbumIndex {
  schemaVersion: 1
  kind: 'ranker-albums'
  revision: number
  publishedAt: string
  albums: Partial<Record<RankedAlbum | 'lieutenants', AlbumMember[]>>
}

export const albumIndexFile = 'ranker-albums.json'
export const safeAlbumId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(value)
export const isMainAlbumTier = (tier: string) => mainTiers.some(value => value === tier)

export function isSafeAlbumFolder(folder: unknown, type: RankedAlbum | 'lieutenants') {
  if (typeof folder !== 'string' || ownerPrivatePath(folder) || folder.split('/').includes('art-private')) return false
  if (type === 'characters') return /^characters\/[a-z0-9][a-z0-9-]*$/.test(folder)
  const parts = folder.split('/')
  const enemyParts = type === 'bosses' ? ['enemies', 'cast'] : ['enemies', 'lieutenants', 'cast']
  const [tier, group, member] = parts.slice(enemyParts.length)
  return parts.length === enemyParts.length + 3 && enemyParts.every((part, i) => part === parts[i]) &&
    typeof tier === 'string' && /^tier-[1-9][0-9]*$/.test(tier) && safeAlbumId(group) && safeAlbumId(member)
}
