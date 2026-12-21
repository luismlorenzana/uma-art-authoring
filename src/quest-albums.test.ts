import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { prepareQuestAlbums } from './quest-albums.js'
import { digest } from './private-art.js'
import { entries, library, universes, type Mounts } from './gallery-data.js'
import { galleryPage } from './gallery-pages.js'

const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })
const png = (mark = 0) => { const b = Buffer.alloc(64); Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(b); b.write('IHDR', 12); b.writeUInt32BE(20, 16); b.writeUInt32BE(30, 20); b[63] = mark; return b }

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'quest-albums-')); roots.push(root)
  const work = join(root, 'work'), quest = join(work, 'high-fantasy'), mounts: Mounts = { work, art: join(root, 'art'), enemy: join(root, 'enemy') }
  const put = (file: string, value: unknown) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, Buffer.isBuffer(value) ? value : JSON.stringify(value)) }
  const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
  put(join(quest, 'cast/roster.json'), { characters: [{ id: 'actor-one', name: 'Pilot One', tier: 'T1', record: '../characters/pilot-one/character.json' }] })
  const actors = [
    { type: 'characters', id: 'pilot-one', actorId: 'actor-one', folder: join(quest, 'characters/pilot-one'), name: 'Pilot One' },
    { type: 'bosses', id: 'unit-one', actorId: 'unit-one', folder: join(quest, 'enemies/cast/tier-1/01-pilot-one/shared-name'), name: 'Shared Name' },
    { type: 'lieutenants', id: 'unit-two', actorId: 'unit-two', folder: join(quest, 'enemies/lieutenants/cast/tier-1/01-pilot-one/shared-name'), name: 'Shared Name' },
  ] as const
  for (const [index, actor] of actors.entries()) {
    put(join(actor.folder, 'character.json'), { id: actor.actorId, name: actor.name, key: actor.id, uma: { name: 'Pilot One' } })
    put(join(actor.folder, 'active-study.json'), { activeVersion: 'v003', ownerApproved: index < 2 })
    put(join(actor.folder, 'v003/native/base.png'), png(index))
    put(join(actor.folder, 'v003/manifest.json'), { fullBodyAssets: index < 2 ? [{ id: 'village-base', outfit: 'village', image: 'native/base.png', width: 20, height: 30, sha256: digest(png(index)), approval: { status: 'approved', by: 'owner' } }] : [] })
  }
  const prepare = (args: { dryRun?: boolean; check?: boolean } = {}) => prepareQuestAlbums({ work, ...args })
  return { root, work, quest, mounts, actors, put, read, prepare }
}

it('prepares all three species without touching bases, grants no approvals and detects missing/stale inputs', () => {
  const f = fixture(), base = join(f.actors[0].folder, 'v003/native/base.png'), before = readFileSync(base)
  expect(f.prepare({ dryRun: true })).toMatchObject({ actors: 3, approvedQuestCharacters: 2, pendingQuestCharacters: 1, copiedImages: 0 })
  expect(existsSync(join(f.actors[0].folder, 'dialogue-portraits'))).toBe(false)
  expect(f.prepare()).toMatchObject({ actors: 3, sectionsPerActor: 3, approvedQuestBases: 2, copiedImages: 0 })
  expect(readFileSync(base)).toEqual(before)
  const expressions = join(f.actors[0].folder, 'dialogue-portraits')
  expect(readFileSync(join(expressions, 'emotes/brief.md'), 'utf8')).toContain('docs/workflows/face-emotes.md')
  expect(f.read(join(expressions, 'inputs.json')).bases).toEqual([])
  expect(existsSync(join(expressions, 'active-study.json'))).toBe(false)
  expect(existsSync(join(expressions, 'emotes/index.json'))).toBe(false)
  expect(f.prepare({ check: true }).changedFiles).toBe(0)
  const sprite = join(f.quest, 'enemies/categories/character-sprites/characters/unit-one')
  expect(f.read(join(sprite, 'inputs.json')).bases[0].sha256).toBe(digest(png(1)))
  expect(f.read(join(sprite, 'active-study.json')).ownerApproved).toBe(false)
  expect(f.read(join(sprite, 'v001/manifest.json')).fullBodyAssets).toEqual([])
  const elf = join(f.quest, 'enemies/lieutenants/categories/character-sprites/characters/unit-two')
  expect(f.read(join(elf, 'inputs.json')).status).toBe('awaiting-approved-quest-base')
  expect(f.read(join(elf, 'inputs.json')).role).toBe('elf')
  expect(f.read(join(elf, 'inputs.json')).bases).toEqual([])
  rmSync(join(sprite, 'inputs.json'))
  expect(() => f.prepare({ check: true })).toThrow(/nothing was written/)
  expect(existsSync(join(sprite, 'inputs.json'))).toBe(false)
})

it('uses the active Ranker race in all three derived album inputs', () => {
  const f = fixture(), actor = f.actors[2]
  f.prepare()
  const member = { identity: actor.actorId, key: 'shared-name', name: actor.name, tier: 'T1',
    folder: 'enemies/lieutenants/cast/tier-1/01-pilot-one/shared-name' }
  f.put(join(f.quest, 'cast/ranker-albums.json'), { schemaVersion: 1, kind: 'ranker-albums', albums: {
    aasimar: [member], lieutenants: [member],
  } })
  expect(f.prepare().changedFiles).toBe(3)
  for (const file of [join(actor.folder, 'dialogue-portraits/inputs.json'), join(actor.folder, 'splash-art/inputs.json'),
    join(f.quest, 'enemies/lieutenants/categories/character-sprites/characters', actor.actorId, 'inputs.json')]) {
    expect(f.read(file)).toMatchObject({ role: 'aasimar', status: 'awaiting-approved-quest-base', bases: [] })
  }
  expect(f.prepare({ check: true }).changedFiles).toBe(0)
})

it('keeps legacy portraits out of the expression album and isolates splash and sprite studies', () => {
  const f = fixture(); f.prepare()
  const universe = universes.find(item => item.slug === 'high-fantasy')!
  for (const actor of f.actors) {
    const expressions = join(actor.folder, 'dialogue-portraits')
    f.put(join(expressions, 'active-study.json'), { activeVersion: 'v002' })
    f.put(join(expressions, 'v002/neutral.png'), png())
    f.put(join(expressions, 'v002/happy.png'), png(1))
    f.put(join(expressions, 'v002/manifest.json'), { assets: [{ outfit: 'village', base: 'neutral.png', outputs: [{ expression: 'happy', image: 'happy.png' }] }] })
    const splash = join(actor.folder, 'splash-art')
    f.put(join(splash, 'v001/scene.png'), png())
    f.put(join(splash, 'v001/manifest.json'), { assets: [{ id: 'scene-one', image: 'scene.png', title: actor.type + ' scene' }] })
    const subject = entries(f.mounts, universe, actor.type, 'character-sprites')[0]!
    f.put(join(subject.folder, 'v001/sprite.png'), png())
    f.put(join(subject.folder, 'v001/manifest.json'), { fullBodyAssets: [{ id: 'pose-one', image: 'sprite.png', title: actor.type + ' pose' }] })
    const baseURL = `/gallery/high-fantasy/${actor.type}/${actor.id}`
    const expressionsHTML = galleryPage(f.mounts, baseURL, new URLSearchParams('view=expressions'))!
    expect(expressionsHTML).toContain('No approved face emotes yet.')
    expect(expressionsHTML).not.toContain('dialogue-portraits/v002/')
    const splashHTML = galleryPage(f.mounts, baseURL, new URLSearchParams('view=splash'))!
    expect(splashHTML).toContain(actor.type + ' scene')
    const spriteHTML = galleryPage(f.mounts, baseURL, new URLSearchParams('view=character-sprites'))!
    expect(spriteHTML).toContain('/sprites" aria-current="page"')
    expect(spriteHTML).toContain(actor.type + ' pose')
    expect(spriteHTML).not.toContain('characters/actor-one/')
    if (actor.type !== 'lieutenants') expect(spriteHTML).toContain('Approved Quest base:')
    else expect(spriteHTML).toContain('An approved Quest base is needed')
  }
  const human = entries(f.mounts, universe, 'bosses')[0]!
  expect(library(f.mounts, universe, 'bosses').files(human)[0]?.status).toBe('Approved')
})

it('preserves authored section manifests, current pointers and approvals when refreshing preparation', () => {
  const f = fixture(), folder = join(f.actors[0].folder, 'dialogue-portraits')
  f.put(join(folder, 'active-study.json'), { activeVersion: 'v008', ownerApproved: true })
  f.put(join(folder, 'v008/manifest.json'), { assets: [{ id: 'owner-selection', marker: 'invented fixture' }] })
  const before = readFileSync(join(folder, 'v008/manifest.json'))
  f.prepare(); f.prepare()
  expect(readFileSync(join(folder, 'v008/manifest.json'))).toEqual(before)
  expect(f.read(join(folder, 'active-study.json'))).toEqual({ activeVersion: 'v008', ownerApproved: true })
  expect(existsSync(join(folder, 'v001/manifest.json'))).toBe(false)
})

it('groups Quest Base Art by outfit key and keeps seasons in calendar order', () => {
  const f = fixture(), actor = f.actors[0], version = join(actor.folder, 'v003')
  const outfits = [
    ['winter', 'Lined Coat'],
    ['night-ball', 'Night Ball · Midnight Long-Panel Gown', 'date'],
    ['field-kit', 'Field Kit', 'combat'],
    ['fall', 'Riding Coat'],
    ['evening-look', 'Evening Look', 'date'],
    ['legacy-outfit', 'Legacy Outfit'],
    ['summer', 'Linen Crop'],
    ['spring', 'Curved Coat'],
    ['sleepwear', 'Deep Crossover Set', 'date'],
    ['work-outfit', 'Mining Workwear', 'date'],
    ['swimwear', 'Swimwear', 'date'],
    ['knight-armor', 'Crystal Armor · Wingless', 'combat'],
    ['knight-armor-arcane-wings', 'Crystal Armor · Arcane Wings', 'combat'],
  ]
  f.put(join(version, 'manifest.json'), { fullBodyAssets: outfits.map(([outfit, title, baseArtGroup], index) => {
    const image = outfit + '.png', bytes = png(index)
    f.put(join(version, image), bytes)
    return { id: outfit, outfit, title, image, width: 20, height: 30, sha256: digest(bytes), baseArtGroup,
      characterKey: actor.id, ownerApproved: true, approval: { status: 'approved', by: 'owner' } }
  }) })

  const route = '/gallery/high-fantasy/characters/' + actor.id
  const base = galleryPage(f.mounts, route, new URLSearchParams())!
  expect([...base.matchAll(/<h2>([^<]+)<\/h2>|<figcaption><strong>([^<]+)<\/strong>/g)].map(([, group, outfit]) => group ?? outfit))
    .toEqual(['Seasonal Outfits', 'Spring', 'Summer', 'Fall', 'Winter',
      'Date Outfits', 'Pajamas', 'Swimwear', 'Mining Work', 'Evening Look', 'Night Ball',
      'Combat', 'Knight Armor', 'Knight Awakened', 'Field Kit', 'Other Base Art', 'Legacy Outfit'])
  expect(galleryPage(f.mounts, route, new URLSearchParams('view=splash'))).not.toContain('<h2>Seasonal Outfits</h2>')
})

it('refuses changed or private bases before writing any section', () => {
  const f = fixture()
  f.put(join(f.actors[1].folder, 'v003/native/base.png'), png(9))
  expect(() => f.prepare()).toThrow(/no album files were written/)
  expect(existsSync(join(f.actors[0].folder, 'dialogue-portraits'))).toBe(false)
  const g = fixture(), mf = join(g.actors[0].folder, 'v003/manifest.json'), manifest = g.read(mf)
  manifest.fullBodyAssets[0].image = 'owner-private/base.png'; g.put(mf, manifest)
  expect(() => g.prepare()).toThrow(/OWNER_ONLY_DIRECTORY/)
  expect(existsSync(join(g.actors[0].folder, 'dialogue-portraits'))).toBe(false)
})

it('keeps the same relative references when the content root is reached through a directory link', () => {
  const f = fixture(); f.prepare()
  const alias = join(f.root, 'linked-content')
  symlinkSync(f.work, alias, process.platform === 'win32' ? 'junction' : 'dir')
  expect(prepareQuestAlbums({ work: alias, check: true }).changedFiles).toBe(0)
})

it('shows the original Quest source followed by the same actor’s verified Farm Spring plate during intake', () => {
  const f = fixture(), actor = f.actors[0]
  f.put(join(actor.folder, 'v003/manifest.json'), { fullBodyAssets: [] })
  const farm = join(f.work, 'farm-life'), farmFolder = 'characters/farm-only-key', member = join(farm, farmFolder)
  f.put(join(actor.folder, 'character.json'), { id: actor.actorId, references: [
    { kind: 'art', sourceUniverse: 'cyberpunk', file: 'references/old-pilot.png' },
    { kind: 'art', file: 'references/original.png' }, { kind: 'face', file: 'references/profile.png' },
  ] })
  for (const file of ['old-pilot.png', 'original.png', 'profile.png']) f.put(join(actor.folder, 'references', file), png())
  f.put(join(farm, 'cast/ranker-albums.json'), { schemaVersion: 1, kind: 'ranker-albums', revision: 1,
    albums: { characters: [{ identity: actor.actorId, key: 'farm-only-key', name: actor.name, folder: farmFolder, tier: 'T1' }] } })
  f.put(join(member, 'character.json'), { id: actor.actorId })
  f.put(join(member, 'active-study.json'), { activeVersion: 'v004', ownerApproved: true })
  const plate = { outfit: 'spring', characterKey: 'farm-only-key', image: 'spring.png', sha256: digest(png(1)), width: 20, height: 30,
    approval: { status: 'approved', by: 'owner' } }
  f.put(join(member, 'v004/manifest.json'), { fullBodyAssets: [plate] })
  f.put(join(member, 'v004/spring.png'), png(1))
  const render = (tab = '') => galleryPage(f.mounts, '/character-art/uma-quest/uma/pilot-one' + tab, new URLSearchParams())!
  const art = render()
  expect(art).not.toContain('old-pilot.png')
  expect(art).toContain('farm-life/characters/farm-only-key/v004/spring.png')
  expect(art.indexOf('Original full-body reference')).toBeLessThan(art.indexOf('Approved Uma Farm Spring base'))
  expect(art.indexOf('Approved Uma Farm Spring base')).toBeLessThan(art.indexOf('Original profile portrait'))
  expect(render('/sprites')).not.toContain('spring.png')

  f.put(join(member, 'v004/spring.png'), png(2))
  expect(render()).toContain('Farm Spring reference pending.')
  expect(render()).not.toContain('spring.png')

  f.put(join(member, 'v004/manifest.json'), { fullBodyAssets: [{ ...plate, outfit: 'summer' }] })
  const { characterKey: _key, ...approved } = plate
  f.put(join(farm, 'approved/manifest.json'), { assets: [{ ...approved, character: 'Farm Only Key' }] })
  f.put(join(farm, 'approved/spring.png'), png(1))
  expect(render()).toContain('farm-life/approved/spring.png')

  f.put(join(farm, 'approved/manifest.json'), { assets: [{ ...approved, character: 'Another Person' }] })
  expect(render()).toContain('Farm Spring reference pending.')
})

it('hides intake references in a franchise album once the Quest rendition is approved', () => {
  const f = fixture(), roster = join(f.work, 'uma-quest/roster')
  const member = { identity: 'fixture-actor', key: 'fixture-actor', name: 'Fixture Actor', tier: 'T1', spot: 1,
    folder: 'franchise-cast/fixture-actor' }
  const album = join(roster, member.folder)
  f.put(join(roster, 'cast/ranker-albums.json'), { schemaVersion: 1, kind: 'ranker-albums', revision: 1,
    questLayout: 'franchise-cast', albums: { characters: [member] },
    franchiseBoards: [{ id: 'uma', label: 'UMA', members: [{ ...member, album: 'characters' }] }],
  })
  f.put(join(album, 'character.json'), { id: member.identity, key: member.key, name: member.name,
    references: [{ kind: 'art', file: 'references/original.png' }],
  })
  f.put(join(album, 'references/original.png'), png())
  f.put(join(album, 'active-study.json'), { activeVersion: 'v003', ownerApproved: false })
  f.put(join(album, 'v003/native/base.png'), png())
  const manifest = join(album, 'v003/manifest.json')
  const draft = { id: 'fixture-village', outfit: 'village', title: 'Villager', image: 'native/base.png',
    width: 20, height: 30, sha256: digest(png()), ownerApproved: false }
  f.put(manifest, { fullBodyAssets: [draft] })
  const pin = { width: 20, height: 30, sha256: digest(png(1)) }
  const farmSpring = { ...pin, path: 'uma-farm/roster/approved/fixture/spring.png' }
  const cyberpunkOutdoors = { ...pin, path: 'uma-cyberpunk/roster/approved/fixture/outdoors.png' }
  f.put(join(f.work, farmSpring.path), png(1))
  f.put(join(f.work, cyberpunkOutdoors.path), png(1))
  f.put(join(album, 'base-references.json'), {
    kind: 'quest-base-references', schemaVersion: 1, actorId: member.identity, farmSpring, cyberpunkOutdoors,
  })
  const render = () => galleryPage(f.mounts, '/character-art/uma-quest/uma/' + member.identity, new URLSearchParams())!
  const withPins = render()
  expect(withPins).toContain(farmSpring.path)
  expect(withPins).toContain(cyberpunkOutdoors.path)
  expect(withPins).toContain('Original full-body reference')
  expect(withPins).toContain('In progress')

  f.put(manifest, { fullBodyAssets: [{ ...draft, ownerApproved: true, approval: { status: 'approved', by: 'owner' } }] })
  f.put(join(album, 'active-study.json'), { activeVersion: 'v003', ownerApproved: true })
  const selected = render()
  expect(selected).toContain('native/base.png')
  expect(selected).toContain('Approved')
  expect(selected).not.toContain('Base references')
  expect(selected).not.toContain('Original references')
  expect(selected).not.toContain(farmSpring.path)
  expect(selected).not.toContain(cyberpunkOutdoors.path)
})



it('hides parked Quest bands in browsing and keeps direct albums and DLC 1 preparation working', () => {
  const f = fixture(), roster = join(f.work, 'uma-quest/roster')
  const members = ['T4', 'T5', 'T6', 'T7', 'T8'].map(tier => {
    const identity = 'parked-' + tier.toLowerCase(), folder = 'franchise-cast/' + identity
    f.put(join(roster, folder, 'character.json'), { id: identity, name: identity, key: identity })
    return { identity, name: identity, key: identity, tier, spot: 1, folder, album: 'franchise' }
  })
  f.put(join(roster, 'cast/ranker-albums.json'), { schemaVersion: 1, kind: 'ranker-albums', revision: 4,
    questLayout: 'franchise-cast', albums: {}, franchiseBoards: [{ id: 'uma', label: 'UMA', members,
      tierLabels: { T4: 'Tier 4', T5: 'DLC 1', T6: 'DLC 2', T7: 'DLC 3', T8: 'DLC 4' } }] })
  const gallery = (suffix: string) => galleryPage(f.mounts, '/character-art/uma-quest/uma' + suffix, new URLSearchParams())
  expect(gallery('')).toContain('<h2>Tier 4</h2>')
  expect(gallery('')).not.toMatch(/<h2>DLC [1-4]<\/h2>|parked-t[5-8]/)
  for (const tier of ['t5', 't6', 't7', 't8']) {
    expect(gallery('/parked-' + tier)).toContain('<h1>parked-' + tier + '</h1>')
  }
  expect(prepareQuestAlbums({ work: f.work, dlc1: true })).toMatchObject({ actors: 1, pendingQuestCharacters: 1 })
  expect(existsSync(join(roster, 'franchise-cast/parked-t5/splash-art/inputs.json'))).toBe(true)
  expect(existsSync(join(roster, 'franchise-cast/parked-t6/splash-art/inputs.json'))).toBe(false)
})
