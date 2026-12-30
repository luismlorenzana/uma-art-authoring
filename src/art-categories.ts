/** Historical values can occur in old receipts. Discovery and preparation expose no extra categories. */
export type ArtCategory = 'duo-splash' | 'character-sprites' | 'combat-sprites'
type Metadata = { label: string; kind: 'look' | 'splash' }
export const farmCategories = {}
export const cyberpunkCategories = {}
export const questCategories = {}
export const artCategories: Partial<Record<ArtCategory,Metadata>> = {}
export function categoriesFor(_universe: string): Partial<typeof artCategories> {return {}}
export function supportsCategory(universe: string, category: string) {
  return Object.hasOwn(categoriesFor(universe), category)
}
export function isArtCategory(value: unknown): value is ArtCategory {
  return false
}
export const categoryFolder = (category: ArtCategory) => 'categories/' + category

const retiredCyberpunkOutfits = new Set(['street', 'quarters', 'quarters-front', 'ship-casual', 'expedition'])
const retiredHelmet = /^(?:armor-helmet|helmeted-(?:(?:full-combat|space-body|body|combat)-)?armor)$/i

export function retiredCyberpunkBaseArt(asset: { baseArtNumber?: unknown; outfit?: unknown; look?: unknown }): boolean {
  const name = asset.outfit ?? asset.look
  return asset.baseArtNumber === 6 || (typeof name === 'string' && (retiredHelmet.test(name) || retiredCyberpunkOutfits.has(name)))
}
