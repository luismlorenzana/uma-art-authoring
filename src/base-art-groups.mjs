import { farmPajamaOutfit, farmTransformationBases } from './farm-base-art.mjs'

const seasons = ['spring', 'summer', 'fall', 'winter']
export const cyberpunkCoreBaseArtNumbers = [1, 2, 3, 4, 5]

/** @param {unknown} outfit */
export const retiredCyberpunkOutfit = outfit => typeof outfit === 'string' &&
  /^(?:armor-helmet|helmeted-(?:(?:full-combat|space-body|body|combat)-)?armor)$/i.test(outfit)

/** @param {{baseArtNumber?: unknown, outfit?: unknown, look?: unknown}} art */
export const retiredCyberpunkBaseArt = art => art.baseArtNumber === 6 ||
  retiredCyberpunkOutfit(art.outfit) || retiredCyberpunkOutfit(art.look)

const outfitOrder = {
  'farm-life': [seasons, [farmPajamaOutfit, 'swimsuit', 'farm-work', 'garden-party', 'night-out'], farmTransformationBases.map(base => base.outfit)],
  cyberpunk: [[1, 7, 8, 9], [4, 10, 11, 13, 2], [5, 12]],
  'high-fantasy': [seasons, ['sleepwear', 'swimwear', 'work-outfit', 'day-out', 'night-ball'], ['knight-armor', 'knight-armor-arcane-wings']],
}
const cyberpunkLegacyNumbers = new Map([
  ['outdoors', 1], ['biker', 2], ['pajama', 4],
  ['armor', 5], ['space-body-armor', 5], ['full-combat-armor', 5],
  ['summer-outdoors', 7], ['fall-outdoors', 8], ['winter-outdoors', 9],
  ['swimsuit', 10], ['mechanic-work', 11], ['armored-awakened', 12],
  ['garden-party', 13],
])

/** @typedef {{albumSection?: string, outfit?: string, baseArtNumber?: number, baseArtGroup?: string, group?: string}} BaseArtLook */

/**
 * @template {BaseArtLook} T
 * @param {keyof typeof outfitOrder} universe
 * @param {readonly T[]} looks
 */
export function baseArtGroups(universe, looks) {
  if (looks.length && looks.every(look => look.albumSection)) {
    return Object.entries({ seasonal: 'Seasonal Outfits', date: 'Date Outfits', combat: 'Combat', other: 'Other Base Art' })
      .map(([key,title]) => ({ title, works: looks.filter(look => look.albumSection === key) }))
      .filter(group => group.works.length)
  }
  const [seasonSlots, dateSlots, combatSlots] = outfitOrder[universe]
  const visible = universe === 'cyberpunk' ? looks.filter(look => !retiredCyberpunkBaseArt(look)) : looks
  /** @param {BaseArtLook} look */
  const slotOf = look => universe === 'cyberpunk'
    ? look.baseArtNumber ?? cyberpunkLegacyNumbers.get(look.outfit ?? '')
    : look.outfit
  /** @param {readonly (string | number)[]} slots */
  const inSlotOrder = slots => slots.flatMap(slot => visible.filter(look => slotOf(look) === slot))
  const seasonal = inSlotOrder(seasonSlots)
  const dates = inSlotOrder(dateSlots.slice(0, -1))
  const outing = inSlotOrder(dateSlots.slice(-1))
  const combat = inSlotOrder(combatSlots)
  const assigned = new Set([...seasonal, ...dates, ...outing, ...combat])
  const other = []

  for (const look of visible) {
    if (assigned.has(look)) continue
    if (universe === 'high-fantasy' && look.baseArtGroup === 'date') dates.push(look)
    else if ((universe === 'high-fantasy' && look.baseArtGroup === 'combat') ||
      (universe === 'cyberpunk' && look.baseArtNumber === undefined && look.group === 'Combat')) combat.push(look)
    else other.push(look)
  }

  return [
    { title: 'Seasonal Outfits', works: seasonal },
    { title: 'Date Outfits', works: [...dates, ...outing] },
    { title: 'Combat', works: combat },
    { title: 'Other Base Art', works: other },
  ].filter(({ works }) => works.length)
}
