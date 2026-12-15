export const farmWardrobeRevision = 'farm-outfit-dates-v1'
const outfits = ['spring', 'summer', 'fall', 'winter', 'farm-work', 'garden-party', 'kimono', 'dinner', 'swimsuit', 'wedding']
const keyOf = name => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const sha256 = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)

/** Local and published IDs identify the same slot. Staging and filenames cannot rename the slot. */
export function farmOutfitSplashSlot(look, character = look.character) {
  if (!outfits.includes(look.outfit)) return null
  const id = 'date-look-' + look.outfit
  const prefix = typeof character === 'string' ? keyOf(character) + '-splash-' : ''
  return look.id === id || (prefix && look.id === prefix + id) ? id : null
}

export function pinnedFarmOutfitSplash(look, character = look.character) {
  return Boolean(farmOutfitSplashSlot(look, character) && sha256(look.sourceBaseSha256))
}

/** The caller supplies the selected, approved bases for that character. */
export function matchesFarmOutfitBase(look, bases, character = look.character) {
  if (!pinnedFarmOutfitSplash(look, character)) return false
  const matches = bases.filter(base => base.outfit === look.outfit && !base.kind && !base.category)
  const hashes = new Set(matches.map(base => base.sha256))
  return hashes.size === 1 && matches.some(base => base.wardrobeRevision === farmWardrobeRevision && base.sha256 === look.sourceBaseSha256)
}
