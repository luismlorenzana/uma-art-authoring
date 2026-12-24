import { readFileSync, realpathSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { outfitPngPin, verifyOutfitPng } from './farm-outfit-references.js'
import { localReference } from './original-references.js'
import { digest, hash, jsonFile, list, normalSourceFile, row } from './private-art.js'

const roles = ['farm-eye-construction', 'farm-studio-and-materials', 'approved-outside-character-spring-translation',
  'approved-elf-spring-translation'] as const
const read = (root: string, file: string) => row(jsonFile(normalSourceFile(root, file)))
const relativePath = (root: string, file: string) => relative(root, file).replaceAll('\\', '/')

export async function farmSpringConstructionReferences(content: string) {
  const root = 'uma-farm/roster'
  const manifest = `${root}/approved/farm-spring-reference-set.json`
  const set = read(content, manifest)
  if (set.schemaVersion !== 1 || set.kind !== 'farm-spring-authoring-reference-set' ||
      set.studioGuide !== 'approved/style-guide.md') throw new Error('Invalid Farm Spring construction reference set.')
  const studioGuide = `${root}/${set.studioGuide}`
  normalSourceFile(content, studioGuide)
  const references = list(set.references).map(row)
  const retiredRoles = set.retiredRoles === undefined ? [] : list(set.retiredRoles)
  if ((set.retiredRoles !== undefined && !Array.isArray(set.retiredRoles)) ||
      retiredRoles.length > 1 || retiredRoles.some(role => role !== 'approved-elf-spring-translation')) {
    throw new Error('Invalid retired Farm Spring construction reference.')
  }
  const activeRoles = roles.filter(role => !retiredRoles.includes(role))
  if (references.length !== activeRoles.length) throw new Error('Expected one plate for each active Farm Spring construction role.')
  const verify = (reference: Record<string, unknown>, role: string) =>
    verifyOutfitPng(content, outfitPngPin({ ...reference, path: `${root}/${reference.path}` }), role)
  const plates = await Promise.all(activeRoles.map(async role => {
    const matches = references.filter(ref => ref.role === role)
    if (matches.length !== 1 || !matches[0]) throw new Error(`Missing the locked ${role} plate.`)
    return { role, ...await verify(matches[0], role) }
  }))
  const eye = plates[0]!
  const crop = row(set.eyeCrop)
  const { x, y, width, height } = row(crop.rectangle)
  if (crop.sourceRole !== eye.role || crop.sourceSha256 !== eye.sha256 ||
      typeof x !== 'number' || !Number.isSafeInteger(x) || x < 0 ||
      typeof y !== 'number' || !Number.isSafeInteger(y) || y < 0 ||
      typeof width !== 'number' || width !== crop.width || x + width > eye.width ||
      typeof height !== 'number' || height !== crop.height || y + height > eye.height) {
    throw new Error('The locked Farm eye-and-nose crop needs a valid rectangle on the pinned eye plate.')
  }
  return { manifest, studioGuide, plates, ...(retiredRoles.length ? { retiredRoles } : {}), eyeCrop: { role: 'farm-eye-and-nose-crop',
    ...await verify(crop, 'Farm eye-and-nose crop'), sourceRole: eye.role, sourceSha256: eye.sha256,
    rectangle: { x, y, width, height },
  } }
}

export function farmSpringIdentityIntake(content: string, folder: string, actorId: string) {
  const contentRoot = realpathSync(content)
  const root = join(content, 'uma-farm/roster')
  const album = resolve(root, folder)
  const file = normalSourceFile(root, join(album, 'character.json'))
  const card = row(jsonFile(file))
  if (card.id !== actorId) throw new Error('The selected Farm character record belongs to another actor.')
  const character = relativePath(contentRoot, file)
  if (actorId.startsWith('soul-')) return { character }
  const references = list(card.references).map(row)
  const originals = (['art', 'face'] as const).map(kind => {
    const role = kind === 'art' ? 'original-full-body' : 'original-profile'
    const matches = references.filter(ref => ref.kind === kind)
    const ref = matches.length === 1 ? matches[0] : undefined
    const source = ref && localReference(root, album, ref)
    if (!ref || !source || !hash(ref.sha256)) throw new Error(`Provide one local checksum-pinned ${role} reference for ${actorId}.`)
    const bytes = readFileSync(source)
    if (digest(bytes) !== ref.sha256 || (ref.bytes !== undefined && ref.bytes !== bytes.length)) {
      throw new Error(`The pinned ${role} reference for ${actorId} differs from its recorded bytes.`)
    }
    return { role, path: relativePath(contentRoot, source), sha256: ref.sha256, bytes: bytes.length }
  })
  return { character, authoringNotes: card.authoringNotes ?? null, originals }
}
