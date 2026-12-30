import { artId, artObjectKey, ART_LABELS, type ArtAddress } from './art-address.js'
import type { ArtUniverse } from './art-taxonomy.js'

const imports = {
  'uma-farm': {
    pajamas: 'pajama', swimsuit: 'swimsuit', 'farm-work': 'work', 'garden-party': 'day-out', 'night-out': 'night-out',
    'magical-transformation-var01': 'combat', 'magical-transformation-var02': 'combat-awakened',
  },
  'uma-quest': {
    sleepwear: 'pajama', swimwear: 'swimsuit', 'work-outfit': 'work', 'day-out': 'day-out', 'night-ball': 'night-out',
    'knight-armor': 'combat', 'knight-armor-arcane-wings': 'combat-awakened',
  },
  'uma-cyberpunk': {
    outdoors: 'spring', 'summer-outdoors': 'summer', 'fall-outdoors': 'fall', 'winter-outdoors': 'winter',
    pajama: 'pajama', swimsuit: 'swimsuit', 'mechanic-work': 'work', 'garden-party': 'day-out', biker: 'night-out',
    armor: 'combat', 'space-body-armor': 'combat', 'full-combat-armor': 'combat', 'armored-awakened': 'combat-awakened',
  },
}

const common = new Map([
  ['pajamas', 'pajama'], ['sleepwear', 'pajama'], ['swimwear', 'swimsuit'], ['workwear', 'work'],
])

/** Import only. Date positions and display titles never select a look. */
export function legacyAddress(game: ArtUniverse, subject: string, outfit: string, form: 'base' | 'splash') {
  const key = outfit.trim().toLowerCase().replace(/[ _]+/g, '-')
  const aliases: Record<string, string> = imports[game]
  const slot = Object.hasOwn(aliases, key) ? aliases[key]! : common.get(key) ?? key
  const section = (Object.keys(ART_LABELS) as (keyof typeof ART_LABELS)[])
    .find(group => Object.hasOwn(ART_LABELS[group], slot))
  if (!section) return
  const address = { game, subject, section, slot, form } as ArtAddress
  artId(address)
  return address
}

export function rendition(address: ArtAddress, digest: string) {
  const key = artObjectKey(address, digest, 'png')
  return { id: artId(address), ...address, objectKey: key, approvedRelativePath: key, outputDigest: digest }
}

export function albumLabel(address: ArtAddress) {
  if (address.section === 'other' || address.section === 'expression' || address.section === 'sprite') return address.slot
  const labels: Record<string, string> = ART_LABELS[address.section]
  return labels[address.slot]!
}
