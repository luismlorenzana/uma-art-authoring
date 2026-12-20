/** Additional Farm collections, independent of the standard wardrobe and story scene set. */
export const farmCategories = {
  'character-sprites': { label: 'Character Sprites', kind: 'look' },
  'duo-splash': { label: 'Duo Splash Art', kind: 'splash' },
} as const

export const cyberpunkCategories = {
  'duo-splash': { label: 'Duo Splash Art', kind: 'splash' },
  'combat-sprites': { label: 'Combat Sprites', kind: 'look' },
} as const

export const questCategories = {
  'character-sprites': { label: 'Character Sprites', kind: 'look' },
} as const

export const artCategories = { ...farmCategories, ...cyberpunkCategories }
export type ArtCategory = keyof typeof artCategories
export function categoriesFor(universe: string): Partial<typeof artCategories> {
  if (universe === 'farm-life') return farmCategories
  if (universe === 'cyberpunk') return cyberpunkCategories
  if (universe === 'high-fantasy') return questCategories
  return {}
}
export function supportsCategory(universe: string, category: string) {
  return Object.hasOwn(categoriesFor(universe), category)
}
export function isArtCategory(value: unknown): value is ArtCategory {
  return typeof value === 'string' && Object.hasOwn(artCategories, value)
}
export const categoryFolder = (category: ArtCategory) => 'categories/' + category

const retiredCyberpunkOutfits = new Set(['street', 'quarters', 'quarters-front', 'ship-casual', 'expedition'])
const retiredHelmet = /^(?:armor-helmet|helmeted-(?:(?:full-combat|space-body|body|combat)-)?armor)$/i

export function retiredCyberpunkBaseArt(asset: { baseArtNumber?: unknown; outfit?: unknown; look?: unknown }): boolean {
  const name = asset.outfit ?? asset.look
  return asset.baseArtNumber === 6 || (typeof name === 'string' && (retiredHelmet.test(name) || retiredCyberpunkOutfits.has(name)))
}
