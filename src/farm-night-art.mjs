const retiredCategories = new Set(['pajama-outfits', 'wedding-anniversary-outfits', 'pajama-splash', 'wedding-anniversary-splash'])

/** Night outfit keys are historical. The Farm uses the regular Dinner and Wedding wardrobe. */
export function retiredNightOutfit(outfit) {
  return /^(?:pajamas?(?:-|$)|wedding-anniversary(?:-|$)|wedding-night(?:-|$))/.test(String(outfit ?? ''))
}

export function retiredFarmHistoricalOutfit(outfit) {
  return outfit === 'kimono' || outfit === 'dinner'
}

/** The normal Farm album and publisher skip retired wardrobe art. Duo art and sprites have their own categories. */
export function retiredFarmArt(universe, look) {
  if (universe !== 'farm-life') return false
  if (look.category) return retiredCategories.has(String(look.category))
  if (retiredFarmHistoricalOutfit(look.outfit)) return true
  if (look.outfit === 'pajamas' && look.kind !== 'splash' &&
      typeof look.id === 'string' && look.id.endsWith('-pajamas')) return false
  if (retiredNightOutfit(look.outfit)) return true
  const keys = [look.id, look.scene, look.shortId].map(value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-'))
  return keys.some(key => /(?:^|-)(?:night-pajamas-|night-anniversary-|wedding-night(?:-|$)|quiet-evening(?:-|$)|pajamas?(?:-|$))/.test(key))
}
