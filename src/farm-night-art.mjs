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

/** @param {unknown} outfit */
export function retiredPajamaOutfit(outfit) {
  return /^(?:pajamas?(?:-|$)|wedding-anniversary(?:-|$)|wedding-night(?:-|$))/.test(String(outfit ?? ''))
}

/** @param {string} universe @param {{id?: unknown, scene?: unknown, sceneId?: unknown, outfit?: unknown, title?: unknown, category?: unknown, kind?: unknown}} look */
export function retiredFarmArt(universe, look) {
  if (universe !== 'farm-life') return false
  if (look.category) return /^(?:pajama-outfits|pajama-splash|wedding-anniversary-outfits|wedding-anniversary-splash)$/.test(String(look.category))
  if (look.outfit === farmPajamaOutfit) {
    const scene = look.scene || look.sceneId
    if (scene === farmPajamaScene) return false
    if (!scene && typeof look.id === 'string') {
      const suffix = look.kind === 'splash' ? farmPajamaScene : farmPajamaOutfit
      if (look.id.endsWith('-' + suffix)) return false
    }
  }
  if (retiredPajamaOutfit(look.outfit)) return true
  const keys = [look.id, look.scene, look.title].map(value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-'))
  return keys.some(key => /(?:^|-)(?:night-pajamas-|night-anniversary-|wedding-night(?:-|$)|quiet-evening(?:-|$)|pajamas?(?:-|$))/.test(key))
}
