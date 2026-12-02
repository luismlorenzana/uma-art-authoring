/** The numbered pajama looks used by the Farm authoring and review tools. */
export const pajamaSlots = Object.freeze([1, 2, 5, 9, 10])

/** @param {unknown} outfit */
export function retiredPajamaOutfit(outfit) {
  const slot = /^pajamas-([1-9]|10)$/.exec(String(outfit ?? ''))?.[1]
  return slot !== undefined && !pajamaSlots.includes(Number(slot))
}

/** @param {string} universe @param {{id?: unknown, scene?: unknown, shortId?: unknown, outfit?: unknown, title?: unknown, category?: unknown, kind?: unknown}} look */
export function retiredFarmArt(universe, look) {
  if (universe !== 'farm-life') return false
  const keys = [look.id, look.scene, look.shortId, look.title].map(value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-'))
  if (look.category === 'pajama-outfits' || look.category === 'pajama-splash') {
    const retiredSlot = keys.some(key => {
      const slot = /(?:^|-)pjm(\d{2})(?:-|$)/.exec(key)?.[1]
      return slot !== undefined && !pajamaSlots.includes(Number(slot))
    })
    if (retiredSlot || retiredPajamaOutfit(look.outfit)) return true
    return look.category === 'pajama-splash' && keys.some(key => /(?:^|-)(?:window|couch|sofa)(?:-|$)/.test(key))
  }
  if (look.category || look.kind !== 'splash') return false
  return keys.slice(0, 3).some(key => /(?:^|-splash-)(?:wedding-night-seated|wedding-night-bedside-flustered|wedding-night-recline|wedding-night-cropped-recline-wide-loving|quiet-evening-loving|pajamas-recline|pajamas-cropped-recline-wide-loving)$/.test(key)) ||
    keys.some(key => /(?:^|-)(?:pajamas?-(?:by-the-)?window|pajamas?-(?:couch|sofa)|standing-near-(?:the-)?window|sitting-(?:down-)?(?:on-|in-)?(?:the-)?sofa)(?:-|$)/.test(key)) ||
    (/^pajamas(?:-|$)/i.test(String(look.outfit)) && keys.some(key => /(?:^|-)(?:window|couch|sofa)(?:-|$)/.test(key)))
}
