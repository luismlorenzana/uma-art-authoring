import { ART_UNIVERSES, type ArtUniverse } from './art-taxonomy.js'

export const ART_SECTIONS = ['seasonal', 'date', 'combat', 'other', 'expression', 'sprite'] as const
export const DATE_LOOKS = ['pajama', 'swimsuit', 'work', 'day-out', 'night-out'] as const
export const ART_LABELS = {
  seasonal: { spring: 'Spring', summer: 'Summer', fall: 'Fall', winter: 'Winter' },
  date: { pajama: 'Pajama', swimsuit: 'Swimsuit', work: 'Work', 'day-out': 'Day Out', 'night-out': 'Night Out' },
  combat: { combat: 'Combat', 'combat-awakened': 'Combat Awakened' },
} as const

type LookSlot = { [K in keyof typeof ART_LABELS]: { section: K; slot: keyof typeof ART_LABELS[K] } }[keyof typeof ART_LABELS]
export type ArtAddress = { game: ArtUniverse; subject: string } & (
  | ((LookSlot | { section: 'other'; slot: string }) & { form: 'base' | 'splash' })
  | { section: 'expression'; slot: string; form: 'face' | 'sheet' }
  | { section: 'sprite'; slot: string; form: 'frame' | 'sheet' }
)

function slug(value: string): void {
  if (typeof value !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)) throw new Error('Invalid art segment')
}

/** Stable across re-exports and roster moves. The subject is an opaque album key. */
export function artId({ game, section, slot, subject, form }: ArtAddress): string {
  if (!ART_UNIVERSES.some(u => u.id === game) || !ART_SECTIONS.includes(section)) throw new Error('Unknown art scope')
  slug(subject)
  slug(slot)
  if (section === 'expression') {
    if (form !== 'face' && form !== 'sheet') throw new Error('Invalid expression')
  } else if (section === 'sprite') {
    if (form !== 'frame' && form !== 'sheet') throw new Error('Invalid sprite')
  } else {
    if (form !== 'base' && form !== 'splash') throw new Error('Invalid look form')
    if (section === 'other') {
      if (slot.split('-').includes('wedding') || Object.values(ART_LABELS).some(group => Object.hasOwn(group, slot))) {
        throw new Error('Retired or reserved look')
      }
    } else if (!Object.hasOwn(ART_LABELS[section], slot)) throw new Error('Unknown look')
  }
  return [game, section, slot, subject, form].join('_')
}

export function parseArtId(id: string): ArtAddress {
  const [game, section, slot, subject, form] = id.split('_')
  const address = { game, section, slot, subject, form } as ArtAddress
  if (artId(address) !== id) throw new Error('Noncanonical art ID')
  return address
}

/** Mirrors the approved album's relative path in the bucket. */
export function artObjectKey(address: ArtAddress, sha256: string, format: 'png' | 'webp' | 'avif'): string {
  if (!/^[a-f0-9]{64}$/.test(sha256) || !['png', 'webp', 'avif'].includes(format)) throw new Error('Invalid art file')
  const id = artId(address)
  return ['character-art', 'v2', address.game, address.section, address.slot, address.subject,
    id + '.' + sha256 + '.' + format].join('/')
}

export function parseArtObjectKey(key: string) {
  const [id, sha256, format] = key.slice(key.lastIndexOf('/') + 1).split('.')
  if (!id || !sha256 || (format !== 'png' && format !== 'webp' && format !== 'avif')) throw new Error('Invalid art file')
  const address = parseArtId(id)
  if (artObjectKey(address, sha256, format) !== key) throw new Error('Noncanonical art key')
  return { address, sha256, format }
}

/** Reject a splash from a different album, even if the same image was reused. */
export function verifyArtPair(base: ArtAddress, splash: ArtAddress): void {
  if (base.form !== 'base' || splash.form !== 'splash' || artId({ ...base, form: 'splash' }) !== artId(splash)) {
    throw new Error('Mismatched base and splash')
  }
}
