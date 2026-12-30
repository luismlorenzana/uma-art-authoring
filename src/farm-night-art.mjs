import { farmPajamaOutfit, farmPajamaScene } from './farm-base-art.mjs'

/** Historical solo night art. Retired originals and their approvals remain in their versioned studies. */
export const pajamaSlots = [1, 2, 5, 9, 10]
export const farmNightWardrobes = {
  'pajama-outfits': { prefix: 'pajamas', code: 'PJM', slots: pajamaSlots, maxSlot: 10 },
  'wedding-anniversary-outfits': { prefix: 'wedding-anniversary', code: 'AN', slots: [1, 2, 3, 4, 5], maxSlot: 5 },
}

/** Resolve the portrait key from a selected wardrobe record, including older titles and IDs. */
export function farmNightPortraitKey(category, asset) {
  if (!Object.hasOwn(farmNightWardrobes, category)) return undefined
  const { prefix, code, maxSlot } = farmNightWardrobes[category]
  const pattern = new RegExp('(?:^|-)(?:' + prefix + '-|' + code.toLowerCase() + '-?)(\\d{1,2})(?=-|$)', 'g')
  const slots = new Set()
  for (const value of [asset.outfit, asset.id, asset.title]) {
    if (typeof value !== 'string') continue
    const tokens = value.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    for (const match of tokens.matchAll(pattern)) {
      const slot = Number(match[1])
      if (slot >= 1 && slot <= maxSlot) slots.add(slot)
    }
  }
  if (slots.size > 1) throw Error('A numbered Farm wardrobe record names conflicting slots')
  return slots.size === 1 ? prefix + '-' + [...slots][0] : undefined
}

const retiredCategories = new Set(Object.keys(farmNightWardrobes).flatMap(group => [group, group.replace(/-outfits$/, '-splash')]))

/** @param {unknown} outfit */
export function retiredNightOutfit(outfit) {
  return /^(?:pajamas?(?:-|$)|wedding-anniversary(?:-|$)|wedding-night(?:-|$))/.test(String(outfit ?? ''))
}

export const retiredPajamaOutfit = retiredNightOutfit

export function retiredFarmHistoricalOutfit(outfit) {
  return outfit === 'kimono' || outfit === 'dinner' || outfit === 'wedding'
}

/** The normal Farm album and publisher skip retired wardrobe art. Duo art and sprites have their own categories. */
export function retiredFarmArt(universe, look) {
  if (universe !== 'farm-life') return false
  if (look.category) return retiredCategories.has(String(look.category))
  if (retiredFarmHistoricalOutfit(look.outfit)) return true
  if (look.outfit === farmPajamaOutfit && look.kind !== 'splash' &&
      typeof look.id === 'string' && look.id.endsWith('-pajamas')) return false
  if (retiredNightOutfit(look.outfit)) return true
  const keys = [look.id, look.scene, look.shortId].map(value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-'))
  return keys.some(key => /(?:^|-)(?:night-pajamas-|night-anniversary-|wedding-night(?:-|$)|quiet-evening(?:-|$)|pajamas?(?:-|$))/.test(key))
}

export function retiredFarmGalleryArt(universe, look) {
  if (universe === 'farm-life' && !look.category && look.kind === 'splash' && look.outfit === farmPajamaOutfit &&
      (look.scene === farmPajamaScene || look.sceneId === farmPajamaScene ||
       (typeof look.id === 'string' && look.id.endsWith('-' + farmPajamaScene)))) return false
  return retiredFarmArt(universe, look)
}
