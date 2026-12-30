/** Shared names for galleries and publish catalogs. */
export const ART_UNIVERSES = [
  { id: 'uma-farm', label: 'Uma Farm', legacy: 'farm-life', enemyBoard: null },
  { id: 'uma-cyberpunk', label: 'Uma Cyberpunk', legacy: 'cyberpunk', enemyBoard: 'cyberpunk' },
  { id: 'uma-quest', label: 'Uma Quest', legacy: 'high-fantasy', enemyBoard: 'quest' },
] as const

/** The folders published art was filed under before the canon groups (`group-1` to `group-5`). Read only. */
export const EARLIER_ART_FOLDERS: readonly string[] = ['uma', 'gen', 'human', 'elf', 'devil', 'angel']

export const ART_CATEGORIES = [
  { id: 'base-art', label: 'Base Art' },
  { id: 'expressions', label: 'Expressions' },
  { id: 'splash-art', label: 'Splash Art' },
] as const

export type ArtUniverse = typeof ART_UNIVERSES[number]['id']
export type ArtCategory = typeof ART_CATEGORIES[number]['id']

/** One Heroine in a canon group's album. */
export interface AlbumActor {
  identity: string
  name: string
  tier: string
  tierLabel: string
  spot: number
}
