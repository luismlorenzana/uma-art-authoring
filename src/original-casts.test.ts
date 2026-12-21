import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { galleryPage } from './gallery-pages.js'
import type { Mounts } from './gallery-data.js'
import { readCollection, sha256 } from './lib.js'
import { originalCharacterFolder, originalEntry, originalFolder, originalPortraits, originalStudy, originalTabs, originalWorks, prepareOriginalCollection, readOriginalCollection, validateOriginalCollection, type OriginalCollection } from './original-casts.js'

const temporary: string[] = []
afterEach(() => { for (const folder of temporary.splice(0)) rmSync(folder, { recursive: true, force: true }) })
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'original-art-')); temporary.push(root)
  const mounts: Mounts = { work: join(root, 'work'), art: join(root, 'art'), enemy: join(root, 'enemy') }
  const collection: OriginalCollection = {
    schemaVersion: 1, kind: 'original-character-collection', id: 'invented-cast', title: 'Invented People', subtitle: 'Original hierarchy',
    ranks: [
      { id: 'rulers', label: 'Rulers', singular: 'Ruler', expectedCount: 1 },
      { id: 'captains', label: 'Captains', singular: 'Captain', expectedCount: 1, parentRank: 'rulers', membersPerParent: 1 },
      { id: 'retainers', label: 'Retainers', singular: 'Retainer', expectedCount: 1, parentRank: 'captains', membersPerParent: 1 },
      { id: 'ancestors', label: 'Ancestors', singular: 'Ancestor', expectedCount: 1 },
    ],
    courts: [{ id: 'day', title: 'Day Court' }, { id: 'old', title: 'Old Court', ancestral: true }],
    characters: [
      { id: 'ruler-one', name: 'Ruler One', rank: 'rulers', court: 'day', adult: true },
      { id: 'captain-one', name: 'Captain One', rank: 'captains', court: 'day', serves: 'ruler-one', adult: true },
      { id: 'retainer-one', name: 'Retainer One', rank: 'retainers', court: 'day', serves: 'captain-one', adult: true },
      { id: 'ancestor-one', name: 'Ancestor One', rank: 'ancestors', court: 'old', adult: true },
    ],
  }
  const folder = originalFolder(mounts.work, 'cyberpunk', collection.id)
  function put(path: string, value: unknown) { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value)) }
  put(join(folder, 'collection.json'), collection)
  return { root, mounts, collection, folder, put }
}

it('validates the declared rank counts and court-specific serving hierarchy without a ranked cast', () => {
  const { collection, folder } = fixture()
  expect(readOriginalCollection(folder).characters).toHaveLength(4)
  const changed = structuredClone(collection)
  changed.characters[2]!.serves = 'ruler-one'
  expect(() => validateOriginalCollection(changed)).toThrow(/hierarchy|serving/)
  changed.characters[2]!.serves = 'captain-one'
  changed.characters[2]!.court = 'old'
  expect(() => validateOriginalCollection(changed)).toThrow(/court/)
  changed.characters[2]!.court = 'day'
  changed.ranks[1]!.expectedCount = 2
  expect(() => validateOriginalCollection(changed)).toThrow(/count/)
  changed.ranks[1]!.expectedCount = 1
  changed.characters[3]!.id = '../outside'
  expect(() => validateOriginalCollection(changed)).toThrow(/safe/)
  expect(() => originalFolder('/work', 'cyberpunk', '../escape')).toThrow(/path/)
})

it('prepares original references and four pending album sections while preserving authored files', () => {
  const { collection, folder, put } = fixture()
  expect(() => prepareOriginalCollection(folder, collection, { check: true })).toThrow(/missing/)
  expect(existsSync(join(folder, 'rulers'))).toBe(false)
  expect(prepareOriginalCollection(folder, collection, { dryRun: true }).files).toBeGreaterThan(0)
  expect(existsSync(join(folder, 'rulers'))).toBe(false)
  prepareOriginalCollection(folder, collection)
  const own = originalCharacterFolder(folder, collection.characters[0]!)
  const identity = JSON.parse(readFileSync(join(own, 'character.json'), 'utf8'))
  expect(identity).toMatchObject({ id: 'original-invented-cast-ruler-one', adult: true, references: [] })
  expect(readdirSync(join(own, 'references'))).toEqual(['README.md'])
  expect(readdirSync(join(own, 'categories'))).toEqual(['combat-sprites'])
  expect(Object.keys(originalTabs)).toEqual(['art', 'expressions', 'splash', 'combat-sprites'])
  expect(readFileSync(join(own, 'dialogue-portraits/emotes/brief.md'), 'utf8')).toContain('docs/workflows/face-emotes.md')
  expect(existsSync(join(own, 'dialogue-portraits/active-study.json'))).toBe(false)
  for (const tab of Object.keys(originalTabs) as (keyof typeof originalTabs)[]) {
    if (tab === 'expressions') continue
    const study = originalStudy(own, tab)
    expect(study.active).toMatchObject({ activeVersion: 'v001', ownerApproved: false })
    expect(readdirSync(study.versionDir)).toEqual(['manifest.json'])
  }
  put(join(own, 'brief.md'), 'Owner-authored brief')
  put(join(own, 'active-study.json'), { activeVersion: 'v002', ownerApproved: true })
  expect(prepareOriginalCollection(folder, collection).files).toBe(0)
  expect(readFileSync(join(own, 'brief.md'), 'utf8')).toBe('Owner-authored brief')
  expect(originalStudy(own, 'art').active.activeVersion).toBe('v002')
  expect(prepareOriginalCollection(folder, collection, { check: true }).files).toBe(0)
  put(join(own, 'character.json'), { ...identity, court: 'old' })
  expect(() => prepareOriginalCollection(folder, collection)).toThrow(/identity differs/)
  put(join(own, 'character.json'), '{broken')
  expect(() => prepareOriginalCollection(folder, collection, { check: true })).toThrow(/identity differs/)
})

it('adds an independent rank/court gallery with no baseline or published-franchise fallback', () => {
  const { mounts, collection, folder, put } = fixture()
  prepareOriginalCollection(folder, collection)
  // A legacy character deliberately shares the original ruler's display name.
  put(join(mounts.work, 'cyberpunk/cast/roster.json'), { characters: [{ name: 'Ruler One', record: '../characters/ruler-one/character.json' }] })
  put(join(mounts.work, 'cyberpunk/characters/ruler-one/character.json'), { references: [{ kind: 'art', file: 'references/legacy.webp' }] })
  put(join(mounts.work, 'cyberpunk/characters/ruler-one/references/legacy.webp'), 'invented legacy reference')
  put(join(mounts.art, 'universes/cyberpunk/index.json'), { looks: [{ character: 'Ruler One', path: 'images/legacy.png' }] })
  put(join(mounts.art, 'universes/cyberpunk/images/legacy.png'), 'invented legacy art')
  const base = '/character-art/uma-cyberpunk/originals/invented-cast'
  expect(galleryPage(mounts, '/gallery/cyberpunk', new URLSearchParams())).toContain('Invented People')
  expect(galleryPage(mounts, base, new URLSearchParams())).toContain('Ancestors')
  const list = galleryPage(mounts, base + '/rulers', new URLSearchParams())!
  expect(list).toContain('Day Court')
  expect(list).toContain('Not authored yet')
  expect(list).not.toContain('legacy.webp')
  expect(list).not.toContain('legacy.png')
  const page = galleryPage(mounts, base + '/captains/captain-one', new URLSearchParams())!
  expect(page).toContain('Serves <a href="' + base + '/rulers/ruler-one">Ruler One</a>')
  for (const label of Object.values(originalTabs)) expect(page).toContain(label)
  expect(page).not.toContain('Duo Splash Art')
  expect(galleryPage(mounts, base + '/captains/captain-one', new URLSearchParams('view=weapons'))).toBe(page)
  expect(page).not.toContain('legacy.webp')
  expect(galleryPage(mounts, base + '/rulers/ruler-one/extra', new URLSearchParams())).toBeNull()
})

it('replaces a listed album while keeping the original folders and serving links usable', () => {
  const { mounts, collection, folder, put } = fixture()
  collection.ranks.push({ id: 'alternates', label: 'Alternates', singular: 'Ruler', expectedCount: 1 })
  const alternate = { id: 'ruler-two', name: 'Ruler Two', rank: 'alternates', court: 'old' }
  collection.characters.push(alternate)
  collection.albumReplacements = { 'ruler-one': alternate.id }
  put(join(folder, 'collection.json'), collection)
  prepareOriginalCollection(folder, collection)
  const own = originalCharacterFolder(folder, alternate)
  put(join(own, 'v001/body.png'), 'invented alternate body')
  put(join(own, 'v001/manifest.json'), { fullBodyAssets: [{ image: 'body.png', title: 'Approved alternate', approval: { status: 'approved', by: 'owner' } }] })

  const base = '/character-art/uma-cyberpunk/originals/invented-cast'
  const page = (route: string) => galleryPage(mounts, base + route, new URLSearchParams())!
  expect(page('')).not.toContain('href="' + base + '/alternates"')
  expect(page('/rulers')).toContain('href="' + base + '/rulers/ruler-two"')
  expect(page('/rulers')).not.toContain('Ruler One')
  expect(page('/rulers/ruler-two')).toContain('/alternates/old/ruler-two/v001/body.png')
  expect(page('/alternates/ruler-two')).toEqual(page('/rulers/ruler-two'))
  expect(page('/rulers/ruler-one')).toContain('Ruler One')
  expect(page('/captains/captain-one')).toContain('Serves <a href="' + base + '/rulers/ruler-one">Ruler One</a>')
  expect(() => validateOriginalCollection({ ...collection, albumReplacements: { 'ruler-one': 'missing' } })).toThrow(/album replacements/)
})

it('uses the active hierarchy while preserving archived albums and earlier artwork paths', () => {
  const { mounts, collection, folder, put } = fixture()
  const ruler = collection.characters[0]!
  ruler.storage = { rank: 'earlier-rank', court: 'earlier-court' }
  collection.characters.push({ id: 'trial-ruler', name: 'Trial Ruler', rank: 'rulers', court: 'day', archived: true })
  Object.assign(collection.characters[1]!, { archetype: 'Hunter', animal: 'Lynx', brief: 'Original design brief.' })
  put(join(folder, 'collection.json'), collection)
  prepareOriginalCollection(folder, collection)
  const own = originalCharacterFolder(folder, ruler)
  put(join(own, 'v001/body.png'), 'invented ruler art')
  put(join(own, 'v001/manifest.json'), { fullBodyAssets: [{ image: 'body.png', approval: { status: 'approved', by: 'owner' } }] })

  const base = '/character-art/uma-cyberpunk/originals/invented-cast'
  const page = (route: string) => galleryPage(mounts, base + route, new URLSearchParams())!
  expect(page('/rulers')).not.toContain('Trial Ruler')
  expect(page('/rulers/trial-ruler')).toContain('Archive')
  expect(page('/rulers/ruler-one')).toContain('/earlier-rank/earlier-court/ruler-one/v001/body.png')
  expect(page('/earlier-rank/ruler-one')).toEqual(page('/rulers/ruler-one'))
  expect(page('/rulers/ruler-one')).toContain('Captains <a href="' + base + '/captains/captain-one">Captain One</a>')
  expect(page('/captains')).toContain('Hunter · Lynx')
  expect(page('/captains/captain-one')).toContain('/captains/day/captain-one/brief.md')
  expect(page('/captains/captain-one')).toContain('Retainers <a href="' + base + '/retainers/retainer-one">Retainer One</a>')
  const broken = structuredClone(collection)
  broken.characters[0]!.storage!.court = '../outside'
  expect(() => validateOriginalCollection(broken)).toThrow(/storage/)
})

it('keeps pending artwork out of approval-only albums even if a pointer selects it', () => {
  const { mounts, collection, folder, put } = fixture()
  collection.approvedAlbumsOnly = true
  put(join(folder, 'collection.json'), collection)
  prepareOriginalCollection(folder, collection)
  const own = originalCharacterFolder(folder, collection.characters[0]!)
  const path = '/gallery/cyberpunk/originals/invented-cast/rulers/ruler-one'
  const approval = { status: 'approved', by: 'owner' }
  put(join(own, 'v002/draft.png'), 'pending study')
  put(join(own, 'v002/manifest.json'), { fullBodyAssets: [{ image: 'draft.png', title: 'Pending study' }] })
  put(join(own, 'active-study.json'), { activeVersion: 'v002', ownerApproved: true })

  const page = () => galleryPage(mounts, path, new URLSearchParams())!
  expect(page()).toContain('No approved character art yet.')
  expect(page()).not.toContain('draft.png')
  put(join(own, 'v002/base.png'), 'approved base')
  put(join(own, 'v002/manifest.json'), { fullBodyAssets: [{ image: 'draft.png' }, { image: 'base.png', approval }] })
  expect(page()).toContain('base.png')
  expect(page()).not.toContain('draft.png')

  const faces = originalStudy(own, 'expressions').versionDir
  for (const file of ['draft-set.png', 'approved-set.png', 'draft-expression.png']) put(join(faces, file), file)
  put(join(faces, 'manifest.json'), { assets: [
    { base: 'draft-set.png' },
    { base: 'approved-set.png', approval, outputs: [{ expression: 'Draft', image: 'draft-expression.png', approval: { status: 'pending' } }] },
  ] })
  const expressions = galleryPage(mounts, path, new URLSearchParams('view=expressions'))!
  expect(expressions).toContain('approved-set.png')
  expect(expressions).not.toContain('draft-set.png')
  expect(expressions).not.toContain('draft-expression.png')
})

it('reviews only a character’s own manifest images and composes her original expression recipe', () => {
  const { mounts, collection, folder, put } = fixture()
  prepareOriginalCollection(folder, collection)
  const character = collection.characters[0]!, own = originalCharacterFolder(folder, character)
  put(join(own, 'v001/body.png'), 'invented body')
  put(join(own, '../../../../elsewhere.png'), 'invented outside image')
  put(join(own, 'v001/manifest.json'), { fullBodyAssets: [{ id: 'body', image: 'body.png', title: '<script>bad</script>', approval: { status: 'approved', by: 'owner' } }, { id: 'escape', image: '../../../../elsewhere.png' }] })
  expect(originalWorks(mounts, own, 'art')).toHaveLength(1)
  const page = galleryPage(mounts, '/gallery/cyberpunk/originals/invented-cast/rulers/ruler-one', new URLSearchParams())!
  expect(page).toContain('&lt;script&gt;bad&lt;/script&gt;')
  expect(page).not.toContain('<script>bad</script>')
  const faces = originalStudy(own, 'expressions').versionDir
  put(join(faces, 'base.png'), 'invented base')
  put(join(faces, 'face.png'), 'invented face')
  put(join(faces, 'manifest.json'), { assets: [{ outfit: 'first', base: 'base.png', position: { x: 1, y: 2 }, outputs: [{ expression: 'calm', face: 'face.png' }] }] })
  expect(originalPortraits(mounts, own)[0]!.states).toHaveLength(2)
  const expressions = galleryPage(mounts, '/gallery/cyberpunk/originals/invented-cast/rulers/ruler-one', new URLSearchParams('view=expressions'))!
  expect(expressions).toContain('id="portrait-data"')
  expect(originalEntry(folder, collection, character).id).toBe('original-invented-cast-ruler-one')
  const crops = join(own, 'dialogue-portraits/profile-crops')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lL0AAAAASUVORK5CYII=', 'base64')
  const file = join(crops, 'spring/v001/neutral.png')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, png)
  put(join(crops, 'index.json'), { schemaVersion: 1, kind: 'profile-crops', actorId: 'original-invented-cast-ruler-one',
    outfits: { spring: { crops: { neutral: { version: 'v001', approval: { status: 'approved', by: 'owner', sha256: sha256(png) } } } } } })
  const profileAlbum = galleryPage(mounts, '/gallery/cyberpunk/originals/invented-cast/rulers/ruler-one', new URLSearchParams('view=expressions'))!
  expect(profileAlbum).toContain('profile-crops/spring/v001/neutral.png')
  expect(profileAlbum).not.toContain('id="portrait-data"')
  put(join(mounts.work, 'cyberpunk/approved/manifest.json'), { assets: [] })
  expect(readCollection('cyberpunk', join(mounts.work, 'cyberpunk/approved')).looks).toEqual([])
})

it('frames the exact approved Character Art asset with both guides', () => {
  const { mounts, collection, folder, put } = fixture()
  prepareOriginalCollection(folder, collection)
  const own = originalCharacterFolder(folder, collection.characters[0]!)
  const asset = { id: 'body', image: 'body.png', width: 800, height: 1200, sha256: 'a'.repeat(64), approval: { status: 'approved', by: 'owner' } }
  const framing = { assetId: asset.id, sha256: asset.sha256, eyeY: 200, soleY: 1000, targetEyeY: 225, targetSoleY: 925 }
  const pointer = join(own, 'active-study.json')
  const manifest = join(own, 'v001/manifest.json')
  put(join(own, 'v001/body.png'), 'invented body')
  put(manifest, { fullBodyAssets: [asset] })
  put(pointer, { activeVersion: 'v001', framing })

  const work = originalWorks(mounts, own, 'art')[0]!
  expect(work.frame).toEqual({ width: 800, height: 1200, x: 50, y: 50, scale: 0.875 })
  const page = galleryPage(mounts, '/gallery/cyberpunk/originals/invented-cast/rulers/ruler-one', new URLSearchParams())!
  expect(page).toContain(`class="work-image work-image--framed" href="${work.url}"`)
  expect(page).toContain('viewBox="0 0 800 1200"')
  expect(page).toContain('transform="translate(50 50) scale(0.875)"')

  for (const override of [{ assetId: 'another-asset' }, { sha256: 'b'.repeat(64) }, { targetSoleY: 1200 }, { soleY: framing.eyeY }]) {
    put(pointer, { activeVersion: 'v001', framing: { ...framing, ...override } })
    expect(originalWorks(mounts, own, 'art')[0]!.frame).toBeUndefined()
  }
  put(pointer, { activeVersion: 'v001', framing })
  put(manifest, { fullBodyAssets: [{ ...asset, approval: { status: 'pending' } }] })
  expect(originalWorks(mounts, own, 'art')[0]!.frame).toBeUndefined()
  const splash = originalStudy(own, 'splash')
  put(join(splash.root, 'active-study.json'), { activeVersion: 'v001', framing })
  put(join(splash.versionDir, 'body.png'), 'invented splash')
  put(join(splash.versionDir, 'manifest.json'), { assets: [asset] })
  expect(originalWorks(mounts, own, 'splash')[0]!.frame).toBeUndefined()
})
