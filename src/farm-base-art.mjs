export const farmTransformationBases = /** @type {const} */ ([
  { variantId: 'VAR01', number: 7, outfit: 'magical-transformation-var01', name: 'Magical Girl' },
  { variantId: 'VAR02', number: 8, outfit: 'magical-transformation-var02', name: 'Magical Girl Awakened' },
])

const slots = new Map([
  ['spring', 'Spring'],
  ['summer', 'Summer'],
  ['fall', 'Fall'],
  ['winter', 'Winter'],
  ['farm-work', 'Farm Work'],
  ['garden-party', 'Garden Party'],
  ...farmTransformationBases.map(({ outfit, name }) => [outfit, name]),
  ['swimsuit', 'Swimsuit'],
  ['wedding', 'Wedding'],
].map((slot, index) => {
  const [outfit, name] = slot
  return [outfit, { number: index + 1, label: name }]
}))

/** @param {string} outfit */
export function farmBaseArtSlot(outfit) {
  return slots.get(outfit)
}

export const farmPajamaOutfit = 'pajamas'
export const farmPajamaScene = 'pajamas-bedroom-recline'

const retiredOutfits = new Set(['kimono', 'dinner', 'night-dress', 'wedding'])
/** @param {unknown} value */
const outfitKey = value => typeof value === 'string' ? value.trim().toLowerCase().replace(/[\s_]+/g, '-') : ''

/** @param {unknown} outfit */
export function retiredFarmAlbumOutfit(outfit) {
  return retiredOutfits.has(outfitKey(outfit))
}

/** @param {{outfit?: unknown, look?: unknown, title?: unknown, scene?: unknown, id?: unknown}} asset */
export function retiredFarmAlbumArt({ outfit, look, title, scene, id }) {
  const key = outfitKey(outfit) || outfitKey(look)
  return retiredFarmAlbumOutfit(key || title) || [scene, id].some(value =>
    /(?:^|-)(?:kimono-confession|dinner-garden-date)$/.test(outfitKey(value)))
}
