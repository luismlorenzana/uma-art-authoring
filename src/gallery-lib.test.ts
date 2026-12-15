import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { entries, library, mediaFile, mediaFileAsync, universes, writeEnemyRoster, type Mounts } from './gallery-data.js'
import { bossAlbumRedirect, galleryPage } from './gallery-pages.js'
import { fileFor, fileForAsync, typeOf } from './gallery-lib.js'
import { farmCategories } from './art-categories.js'
import { BOSS_LAYOUT } from './bosses-layout.mjs'

const folders: string[] = []
const blank = new URLSearchParams()
afterEach(() => { for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true }) })

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'gallery-'))
  folders.push(root)
  const mounts: Mounts = { work: join(root, 'work'), art: join(root, 'art'), enemy: join(root, 'enemy') }
  const put = (path: string, value: string | object = 'invented image fixture') => {
    const file = join(root, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value))
  }
  put('work/farm-life/cast/roster.json', { characters: [
    { name: 'Zoe & Vale', tier: 'T1', record: '../characters/zoe-vale/character.json' },
    { name: 'Amber Reed', tier: 'T2', record: '../characters/amber-reed/character.json' },
  ] })
  for (const key of ['zoe-vale', 'amber-reed']) {
    put(`work/farm-life/characters/${key}/character.json`, { references: [{ kind: 'art', file: 'references/art.webp' }] })
    put(`work/farm-life/characters/${key}/references/art.webp`)
  }
  return { mounts, put }
}

it('keeps the ranked order, with the first authored look on the card and an image-only fallback', () => {
  const { mounts, put } = fixture()
  put('work/farm-life/characters/zoe-vale/v001/full-body/first.png')
  const list = galleryPage(mounts, '/gallery/farm-life/characters', blank)!
  expect(list.indexOf('Zoe &amp; Vale')).toBeLessThan(list.indexOf('Amber Reed'))
  expect(list).toContain('full-body/first.png')
  expect(list).toContain('amber-reed/references/art.webp')
  expect(list).not.toContain('zoe-vale/references/art.webp')
  expect(list).not.toContain('Opposes')
})

it('scopes Combat Sprites by enemy album and unit ID', () => {
  const { mounts, put } = fixture()
  const roles = [
    ['bosses', 'enemies', 'unit-one'],
    ['boss-allies', 'enemies/casual', 'unit-one'],
    ['lieutenants', 'enemies/lieutenants', 'unit-two'],
  ] as const
  for (const [type, folder, id] of roles) {
    put(`work/cyberpunk/${folder}/cast/tier-1/01-rider/common-name/character.json`, {
      id, name: 'Common Name', uma: { name: 'Rider One' },
    })
    const work = `work/cyberpunk/${folder}/categories/combat-sprites/characters/${id}/v001`
    const sprite = { id: 'first', outfit: 'first', image: `${type}-sprite.png` }
    put(work + '/manifest.json', { fullBodyAssets: [sprite] })
    put(work + '/' + sprite.image)
    const album = `/gallery/cyberpunk/${type}/${id}`
    const tab = new URLSearchParams('view=combat-sprites')
    expect(galleryPage(mounts, album, tab)).not.toContain(sprite.image)
    put(work + '/manifest.json', { fullBodyAssets: [{ ...sprite, approval: { status: 'approved' } }] })
    const html = galleryPage(mounts, album, tab)!
    expect(html).toContain('/sprites" aria-current="page"')
    expect(html).toContain(sprite.image)
    expect(html.match(/<nav class="tabs"[\s\S]*?<\/nav>/)?.[0].match(/<a /g)).toHaveLength(4)
    expect(galleryPage(mounts, album, blank)).not.toContain(sprite.image)
  }
  const ally = galleryPage(mounts, '/gallery/cyberpunk/boss-allies/unit-one', new URLSearchParams('view=combat-sprites'))!
  expect(ally).toContain('bosses-sprite.png')
  expect(ally).toContain('boss-allies-sprite.png')
  expect(ally).not.toContain('lieutenants-sprite.png')
})

it('shows Combat Sprites and falls back to Character Art for a retired Weapons tab link', async () => {
  const { mounts, put } = fixture()
  put('work/cyberpunk/cast/roster.json', { characters: [
    { name: 'Rider One', tier: 'T1', record: '../characters/rider-one/character.json' },
  ] })
  const path = '/gallery/cyberpunk/characters/rider-one'
  const base = 'work/cyberpunk/categories/'
  put(base + 'weapons/characters/rider-one/v001/manifest.json', {
    fullBodyAssets: [{ id: 'sword', outfit: 'blade', image: 'weapon.png' }],
  })
  put(base + 'weapons/characters/rider-one/v001/weapon.png')
  put(base + 'weapons/approved/review.html', 'Retired review page')
  put('art/universes/cyberpunk/index.json', { looks: [{ character: 'Rider One', category: 'weapons', outfit: 'blade', path: 'published-blade.png' }] })
  put('art/universes/cyberpunk/published-blade.png')
  put(base + 'combat-sprites/approved/manifest.json', {
    assets: [{ character: 'Rider One', id: 'idle', outfit: 'armor', image: 'idle.png', approval: { status: 'approved' } }],
  })
  put(base + 'combat-sprites/approved/idle.png')
  const retired = galleryPage(mounts, path, new URLSearchParams('view=weapons'))!
  expect(retired).toBe(galleryPage(mounts, path, blank))
  expect(retired).toContain('aria-current="page">Base Art</a>')
  expect(retired).not.toMatch(/view=weapons|weapon\.png|published-blade\.png|idle\.png/)
  expect(retired.match(/<nav class="tabs"[\s\S]*?<\/nav>/)?.[0].match(/<a /g)).toHaveLength(5)
  expect(galleryPage(mounts, '/gallery/cyberpunk/weapons/rider-one', blank)).toBeNull()
  await expect(fileForAsync(mounts.work, '/cyberpunk/categories/weapons/approved/review.html')).resolves.toBeNull()
  expect(mediaFile(mounts.work, ['cyberpunk', 'categories', 'weapons', 'characters', 'rider-one', 'v001', 'weapon.png'])).toBeNull()
  const sprites = galleryPage(mounts, path, new URLSearchParams('view=combat-sprites'))!
  expect(sprites).toContain('/sprites" aria-current="page">Sprites</a>')
  expect(sprites).toContain('idle.png')
  expect(sprites).not.toContain('weapon.png')
  expect(galleryPage(mounts, '/gallery/cyberpunk', blank)).not.toContain('>Weapons<')
  expect(galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', blank)).not.toContain('?view=weapons')
})

it('puts the additional collections in each Farm character album and keeps their art separate', () => {
  const { mounts, put } = fixture()
  const farm = galleryPage(mounts, '/gallery/farm-life', blank)!
  for (const [key, category] of Object.entries(farmCategories)) {
    if (key === 'duo-splash') continue // Shared pairs use their own roster and manifests.
    expect(farm).not.toContain(category.label)
    for (const character of ['zoe-vale', 'amber-reed']) {
      const page = galleryPage(mounts, '/gallery/farm-life/characters/' + character, new URLSearchParams('view=' + key))!
      expect(page).toContain(`/${key === "character-sprites" ? "sprites" : key}" aria-current="page">${key === "character-sprites" ? "Sprites" : category.label}</a>`)
      expect(page.match(/<nav class="tabs"[\s\S]*?<\/nav>/)?.[0].match(/<a /g)).toHaveLength(9)
      expect(page).toContain('No art in this collection yet.')
    }
  }
  put('work/farm-life/categories/pajama-outfits/characters/zoe-vale/v001/manifest.json', {
    fullBodyAssets: [
      { id: 'one', outfit: 'pajamas', image: 'one.png' },
      { id: 'two', outfit: 'pajamas', image: 'two.png' },
    ],
  })
  for (const key of ['one', 'two']) put('work/farm-life/categories/pajama-outfits/characters/zoe-vale/v001/' + key + '.png')
  put('art/universes/farm-life/index.json', { looks: [
    { id: 'anniversary', character: 'Zoe & Vale', category: 'wedding-anniversary-splash', kind: 'splash', path: 'images/anniversary.png' },
  ] })
  put('art/universes/farm-life/images/anniversary.png')
  const outfit = galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams('view=pajama-outfits'))!
  expect(outfit).toContain('one.png')
  expect(outfit).toContain('two.png')
  expect(outfit).not.toContain('anniversary.png')
  const extra = galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams('view=wedding-anniversary-splash'))!
  expect(extra).toContain('images/anniversary.png')
  expect(extra).not.toContain('one.png')
  expect(galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams('view=splash'))).not.toContain('anniversary.png')
  expect(galleryPage(mounts, '/gallery/cyberpunk/pajama-outfits', blank)).toBeNull()
})

it('shows the approved local revision of a numbered look ahead of its cached published copy', () => {
  const { mounts, put } = fixture()
  const version = 'work/farm-life/categories/pajama-outfits/characters/zoe-vale/v002'
  put(version + '/manifest.json', { fullBodyAssets: [
    { id: 'pjm05', character: 'Zoe & Vale', outfit: 'pajamas-5', image: 'revision.png', sha256: 'new-bytes', ownerApproved: true },
  ] })
  put(version + '/revision.png')
  put('art/universes/farm-life/index.json', { looks: [
    { id: 'pajama-outfits-zoe-vale-pjm05', character: 'Zoe & Vale', category: 'pajama-outfits', path: 'images/old.png', sha256: 'old-bytes' },
    { id: 'pajama-outfits-zoe-vale-pjm06', character: 'Zoe & Vale', category: 'pajama-outfits', path: 'images/other.png', sha256: 'other-bytes' },
  ] })
  put('art/universes/farm-life/images/old.png')
  put('art/universes/farm-life/images/other.png')
  const page = galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams('view=pajama-outfits'))!
  expect(page).toContain('revision.png')
  expect(page).not.toContain('images/old.png')
  expect(page).not.toContain('images/other.png')
})

it('filters retired Farm solo splashes from active studies and the published mirror', () => {
  const { mounts, put } = fixture()
  const root = 'work/farm-life/categories/pajama-splash/characters/zoe-vale/v001'
  put(root + '/manifest.json', { assets: [
    { id: 'pjm05-bed', image: 'keep-bed.png', title: 'Bed' },
    { id: 'pjm03-bed', image: 'old-bed.png', title: 'Bed' },
    { id: 'pjm05-couch', image: 'old-sofa.png', title: 'Couch' },
  ] })
  for (const file of ['keep-bed', 'old-bed', 'old-sofa']) put(root + '/' + file + '.png')
  put('art/universes/farm-life/index.json', { looks: [
    { id: 'zoe-vale-splash-pajamas-window', character: 'Zoe & Vale', kind: 'splash', path: 'images/old-window.png' },
  ] })
  put('art/universes/farm-life/images/old-window.png')
  const path = '/gallery/farm-life/characters/zoe-vale'
  const page = galleryPage(mounts, path, new URLSearchParams('view=pajama-splash'))!
  expect(page).toContain('keep-bed.png')
  expect(page).not.toMatch(/old-bed\.png|old-sofa\.png/)
  expect(galleryPage(mounts, path, new URLSearchParams('view=splash'))).not.toContain('old-window.png')
})

it('keeps Farm Character Sprites in its own tab and shows local and published sprites there', () => {
  const { mounts, put } = fixture()
  const path = '/gallery/farm-life/characters/zoe-vale'
  put('work/farm-life/categories/character-sprites/characters/zoe-vale/v001/manifest.json', { fullBodyAssets: [{ id: 'idle', outfit: 'idle', image: 'idle.png' }] })
  put('work/farm-life/categories/character-sprites/characters/zoe-vale/v001/idle.png')
  put('art/universes/farm-life/index.json', { looks: [{ id: 'published-walk', character: 'Zoe & Vale', category: 'character-sprites', path: 'images/walk.png' }] })
  put('art/universes/farm-life/images/walk.png')
  const sprites = galleryPage(mounts, path, new URLSearchParams('view=character-sprites'))!
  expect(sprites).toContain('/sprites" aria-current="page">Sprites</a>')
  expect(sprites).toContain('v001/idle.png')
  expect(sprites).toContain('images/walk.png')
  expect(galleryPage(mounts, path, blank)).not.toContain('v001/idle.png')
  expect(galleryPage(mounts, path, new URLSearchParams('view=splash'))).not.toContain('images/walk.png')
  expect(galleryPage(mounts, '/gallery/cyberpunk', blank)).not.toContain('Character Sprites')
})

it('uses one album route for outfits, layered facial expressions, and splash art', () => {
  const { mounts, put } = fixture()
  const path = '/gallery/farm-life/characters/zoe-vale'
  put('work/farm-life/approved/look.png')
  const sourceBaseSha256 = 'a'.repeat(64), painting = 'b'.repeat(64)
  const base = { character: 'Zoe & Vale', outfit: 'spring', image: 'look.png', sha256: sourceBaseSha256,
    wardrobeRevision: 'farm-outfit-dates-v1', approval: { status: 'approved', by: 'owner', imageSha256: sourceBaseSha256 } }
  put('work/farm-life/approved/manifest.json', { assets: [base] })
  put('work/farm-life/dialogue-portraits/base.png')
  put('work/farm-life/dialogue-portraits/face.png')
  put('work/farm-life/dialogue-portraits/manifest.json', { assets: [{ character: 'zoe-vale', outfit: 'spring', base: 'base.png', position: { x: 2, y: 3 }, outputs: [{ expression: 'happy', face: 'face.png' }] }] })
  const current = { id: 'date-look-spring', outfit: 'spring', character: 'Zoe & Vale', image: 'local.png',
    sha256: painting, sourceBaseSha256, approval: { status: 'approved', by: 'owner', imageSha256: painting } }
  put('work/farm-life/splash-art/manifest.json', { assets: [current] })
  put('work/farm-life/splash-art/local.png')
  put('art/universes/farm-life/index.json', { looks: [
    { ...current, kind: 'splash', id: 'zoe-vale-splash-date-look-spring', path: 'images/copy.png' },
    { ...current, kind: 'splash', id: 'zoe-vale-splash-greeting', path: 'images/scene.png' },
  ] })
  put('art/universes/farm-life/images/copy.png')
  put('art/universes/farm-life/images/scene.png')
  const album = galleryPage(mounts, path, blank)!
  expect(album).toContain('Base Art')
  expect(album).toContain('Expressions')
  expect(album).toContain('Splash Art')
  expect(album).toContain('approved/look.png')
  expect(album).toContain('Open full-body baseline')
  const portraits = galleryPage(mounts, path, new URLSearchParams('view=expressions'))!
  expect(portraits).toContain('"label":"Happy","image":"","face"')
  expect(portraits).toContain('"at":{"x":2,"y":3}')
  const splash = galleryPage(mounts, path, new URLSearchParams('view=splash'))!
  expect(splash).not.toContain('images/scene.png')
  expect(splash).toContain('splash-art/local.png')
  expect(splash).not.toContain('images/copy.png')
  expect(splash).not.toContain('approved/look.png')
  put('work/farm-life/approved/manifest.json', { assets: [{ ...base, sha256: 'c'.repeat(64) }] })
  expect(galleryPage(mounts, path, new URLSearchParams('view=splash'))).not.toContain('local.png')
})

it('prefers approved boss portrait sets and resolves the face for the selected outfit', () => {
  const { mounts, put } = fixture()
  const boss = 'work/cyberpunk/enemies/cast/tier-1/01-captain/unit'
  put(`${boss}/character.json`, { id: 'unit-one', name: 'Unit' })
  put(`${boss}/active-study.json`, { activeVersion: 'v001' })
  put(`${boss}/v001/manifest.json`, { assets: [
    { outfit: 'quarters-front', base: 'old-quarters.png' },
    { outfit: 'pilot', base: 'pilot.png' },
  ] })
  put(`${boss}/v001/old-quarters.png`)
  put(`${boss}/v001/pilot.png`)

  const portraits = 'work/cyberpunk/dialogue-portraits'
  put(`${portraits}/manifest.json`, {
    assets: [
      { unitId: 'unit-two', character: 'Unit', outfit: 'quarters-front', base: 'other-unit.png', neutralOwnerApproved: true },
      { unitId: 'unit-one', outfit: 'quarters-front', base: 'approved-quarters.png', neutralOwnerApproved: true,
        position: { x: 2, y: 3 }, outputs: [
          { expression: 'relieved', faceSha256: 'approved-hash' },
          { expression: 'tender', face: 'v002/tender.png', position: { x: 4, y: 5 } },
          { expression: 'guarded' },
        ] },
    ],
    faces: [
      { character: 'Unit', expression: 'relieved', file: 'armored-relieved.png', outfitScope: ['full-combat-armor'] },
      { character: 'Unit', expression: 'relieved', file: 'default-relieved.png' },
      { character: 'Unit', expression: 'relieved', file: 'older-relieved.png', outfitScope: ['quarters-front'] },
      { character: 'Unit', expression: 'relieved', file: 'approved-relieved.png', outfitScope: ['quarters-front'], sha256: 'approved-hash' },
      { character: 'Unit', expression: 'tender', file: 'older-tender.png' },
      { character: 'Unit', expression: 'guarded', file: 'armored-guarded.png', outfitScope: ['full-combat-armor'] },
    ],
  })
  for (const file of ['other-unit.png', 'approved-quarters.png', 'armored-relieved.png', 'default-relieved.png',
    'older-relieved.png', 'approved-relieved.png', 'older-tender.png', 'v002/tender.png', 'armored-guarded.png']) {
    put(`${portraits}/${file}`)
  }

  const universe = universes.find(({ slug }) => slug === 'cyberpunk')!
  const [entry] = entries(mounts, universe, 'bosses')
  const sets = library(mounts, universe, 'bosses').portraits(entry!)
  expect(sets.map(({ label }) => label)).toEqual(['Quarters Front', 'Pilot'])
  const [quarters] = sets
  expect(quarters!.base).toContain('/approved-quarters.png')
  expect(quarters!.states.map(({ label }) => label)).toEqual(['Neutral', 'Relieved', 'Tender'])
  expect(quarters!.states[1]).toMatchObject({ face: expect.stringContaining('/approved-relieved.png'), at: { x: 2, y: 3 } })
  expect(quarters!.states[2]).toMatchObject({ face: expect.stringContaining('/v002/tender.png'), at: { x: 4, y: 5 } })
})

it('keeps same-name boss and lieutenant dialogue portraits on their respective unit albums', () => {
  const { mounts, put } = fixture()
  const universe = universes[2]
  const cast = 'work/cyberpunk/enemies'
  const folder = 'cast/tier-1/01-captain/common-name'
  put(`${cast}/${folder}/character.json`, { id: 'boss-unit', name: 'Common Name' })
  put(`${cast}/lieutenants/${folder}/character.json`, { id: 'lieutenant-unit', name: 'Common Name' })
  const libraryRoot = 'work/cyberpunk/dialogue-portraits'
  const approval = { status: 'approved', by: 'owner' }
  put(`${libraryRoot}/manifest.json`, { assets: [
    { character: 'common-name', unitId: 'boss-unit', outfit: 'combat-station', base: 'boss.png', approval },
    { character: 'common-name-lieutenant', unitId: 'lieutenant-unit', outfit: 'combat-station', base: 'lieutenant.png', approval },
    { character: 'common-name', outfit: 'legacy-outfit', base: 'legacy.png', approval },
  ] })
  for (const file of ['boss.png', 'lieutenant.png', 'legacy.png']) put(`${libraryRoot}/${file}`)
  const boss = entries(mounts, universe, 'bosses')[0]!
  const lieutenant = entries(mounts, universe, 'lieutenants')[0]!
  const bases = (type: 'bosses' | 'lieutenants', entry: typeof boss) =>
    library(mounts, universe, type).portraits(entry).map(({ base }) => base.split('/').at(-1))
  expect(bases('bosses', boss)).toEqual(['boss.png', 'legacy.png'])
  expect(bases('lieutenants', lieutenant)).toEqual(['lieutenant.png', 'legacy.png'])
})

it('finds published expressions by her name when the portrait index keys her differently from the roster', () => {
  const { mounts, put } = fixture()
  const universe = universes.find(({ slug }) => slug === 'farm-life')!
  put('art/universes/farm-life/portraits/index.json', {
    characters: [{ id: 'zoe-and-vale', name: 'Zoe & Vale' }, { id: 'amber-reed', name: 'Amber Reed' }, { id: 'zoe', name: 'Zoe' }],
    bases: [
      { id: 'zoe-and-vale-spring', character: 'zoe-and-vale', outfit: 'spring', path: 'bases/zoe-spring.png' },
      { id: 'amber-reed-spring', character: 'amber-reed', outfit: 'spring', path: 'bases/amber-spring.png' },
      { id: 'zoe-summer', character: 'zoe', outfit: 'summer', path: 'bases/other-summer.png' },
    ],
    faces: [{ id: 'zoe-and-vale-happy', character: 'zoe-and-vale', expression: 'happy', path: 'faces/zoe-happy.png' }],
    states: [
      { character: 'zoe-and-vale', outfit: 'spring', expression: 'neutral', base: 'zoe-and-vale-spring', face: null, at: null },
      { character: 'zoe-and-vale', outfit: 'spring', expression: 'happy', base: 'zoe-and-vale-spring', face: 'zoe-and-vale-happy', at: { x: 4, y: 5 } },
      { character: 'amber-reed', outfit: 'spring', expression: 'neutral', base: 'amber-reed-spring', face: null, at: null },
    ],
  })
  for (const file of ['bases/zoe-spring.png', 'bases/amber-spring.png', 'bases/other-summer.png', 'faces/zoe-happy.png']) put(`art/universes/farm-life/portraits/${file}`)
  const [zoe, amber] = entries(mounts, universe, 'characters')
  const lib = library(mounts, universe, 'characters')
  const hers = lib.portraits(zoe!)
  expect(hers.map(({ label }) => label)).toEqual(['Spring'])
  expect(hers[0]!.base).toContain('bases/zoe-spring.png')
  expect(hers[0]!.states.map(({ label }) => label)).toEqual(['Neutral', 'Happy'])
  expect(hers[0]!.states[1]).toMatchObject({ at: { x: 4, y: 5 } })
  expect(lib.portraits(amber!).map(({ base }) => base.split('/').at(-1))).toEqual(['amber-spring.png'])
})

it('unions legacy boss looks by unit ID and renders one album without lieutenants of the same name', () => {
  const { mounts, put } = fixture()
  for (const [dir, id] of [['enemies', 'unit-one'], ['enemies/casual', 'unit-one'], ['enemies/lieutenants', 'unit-two']]) {
    put(`work/cyberpunk/${dir}/cast/tier-1/01-captain/common-name/character.json`, { id, name: 'Common Name', uma: { name: 'Captain' } })
  }
  const approval = { status: 'approved', by: 'owner' }
  const pilot = { unitId: 'unit-one', look: 'combat-station', image: 'local-pilot.png', approval, sha256: 'same-pilot' }
  put('work/cyberpunk/enemies/approved/manifest.json', { assets: [pilot, { unitId: 'unit-one', character: 'Common Name', look: 'armor', image: 'boss.png', approval }] })
  put('work/cyberpunk/enemies/approved/boss.png')
  put('work/cyberpunk/enemies/approved/local-pilot.png')
  put('work/cyberpunk/enemies/casual/approved/local-pilot.png')
  put('work/cyberpunk/enemies/casual/approved/manifest.json', { assets: [pilot, { unitId: 'unit-one', look: 'everyday', image: 'ally.png', approval }] })
  put('work/cyberpunk/enemies/casual/approved/ally.png')
  put('enemy/cyberpunk/index.json', { looks: [
    { unitId: 'unit-one', look: 'combat-station', path: 'pilot.png', kind: 'base' },
    { unitId: 'unit-one', look: 'jacket', path: 'jacket.png', kind: 'casual' },
  ] })
  put('enemy/cyberpunk/pilot.png')
  put('enemy/cyberpunk/jacket.png')
  const universe = universes[2]
  const bosses = entries(mounts, universe, 'bosses')
  const lieutenants = entries(mounts, universe, 'lieutenants')
  expect(bosses.map(({ id }) => id)).toEqual(['unit-one'])
  expect(lieutenants.map(({ id }) => id)).toEqual(['unit-two'])
  expect(library(mounts, universe, 'bosses').files(bosses[0]!).map(({ url, group }) => [url.split('/').at(-1), group])).toEqual([
    ['local-pilot.png', 'Shared'], ['boss.png', 'Combat'], ['ally.png', 'Off duty'], ['jacket.png', 'Off duty'],
  ])
  expect(library(mounts, universe, 'lieutenants').files(lieutenants[0]!)).toEqual([])
  expect(galleryPage(mounts, '/gallery/cyberpunk', blank)).not.toContain('/boss-allies')
  expect(bossAlbumRedirect('/gallery/cyberpunk/boss-allies/unit-one')).toBe('/gallery/cyberpunk/bosses/unit-one')
  expect(bossAlbumRedirect('/cyberpunk/enemies/casual/approved/review.html')).toBe('/gallery/cyberpunk/bosses')
  expect(galleryPage(mounts, '/gallery/cyberpunk/boss-allies/unit-one', blank)).toBe(galleryPage(mounts, '/gallery/cyberpunk/bosses/unit-one', blank))
})

it('keeps raw media routes inside the configured root and excludes manifests from image routes', async () => {
  const { mounts, put } = fixture()
  put('work/farm-life/approved/photo with spaces.png')
  expect(fileFor(mounts.work, '/farm-life/approved/photo%20with%20spaces.png')).toMatch(/photo with spaces\.png$/)
  expect(fileFor(mounts.work, '/%2e%2e/file.png')).toBeNull()
  expect(fileFor(mounts.work, '/%ZZ')).toBeNull()
  expect(mediaFile(mounts.work, ['farm-life', 'cast', 'roster.json'])).toBeNull()
  expect(mediaFile(mounts.work, ['..', 'elsewhere.png'])).toBeNull()
  await expect(fileForAsync(mounts.work, '/farm-life/approved/photo%20with%20spaces.png')).resolves.toMatch(/photo with spaces\.png$/)
  await expect(fileForAsync(mounts.work, '/%2e%2e/file.png')).resolves.toBeNull()
  await expect(mediaFileAsync(mounts.work, ['farm-life', 'approved', 'photo with spaces.png'])).resolves.toMatch(/photo with spaces\.png$/)
  await expect(mediaFileAsync(mounts.work, ['farm-life', 'cast', 'roster.json'])).resolves.toBeNull()
  expect(typeOf('file.mjs')).toBe('text/javascript; charset=utf-8')
})

it('reads the migrated boss workspace and ignores the historical approval manifest', () => {
  const { mounts, put } = fixture()
  const root = 'work/cyberpunk/enemies'
  put(root + '/' + BOSS_LAYOUT, { schemaVersion: 1 })
  put(root + '/cast/tier-1/01-captain/unit/character.json', { id: 'unit-one', name: 'Unit One' })
  const approval = { status: 'approved', by: 'owner' }
  put(root + '/approved/manifest.json', { assets: [{ id: 'armor', unitId: 'unit-one', kind: 'combat', image: 'armor.png', approval }] })
  put(root + '/approved/armor.png')
  put(root + '/casual/approved/manifest.json', { assets: [{ id: 'archived', unitId: 'unit-one', image: 'archived.png', approval }] })
  put(root + '/casual/approved/archived.png')
  const spriteFolder = root + '/categories/combat-sprites/characters/unit-one'
  for (const [lane, image] of [['v001', 'combat.png'], ['off-duty/v001', 'quiet.png']]) {
    put(spriteFolder + '/' + lane + '/manifest.json', { fullBodyAssets: [{ id: 'same-slot', image, approval }] })
    put(spriteFolder + '/' + lane + '/' + image)
  }
  const page = '/gallery/cyberpunk/bosses/unit-one'
  const wardrobe = galleryPage(mounts, page, blank)!
  expect(wardrobe).toContain('armor.png')
  expect(wardrobe).not.toContain('archived.png')
  const sprites = galleryPage(mounts, page, new URLSearchParams('view=combat-sprites'))!
  expect(sprites).toContain('combat.png')
  expect(sprites).toContain('quiet.png')
})

it('renders the Bosses album before resolving image files and offers the published fallback', () => {
  const { mounts, put } = fixture()
  const root = 'work/cyberpunk/enemies'
  put(root + '/cast/tier-1/01-captain/unit/character.json', { id: 'unit-one', name: 'Unit One' })
  put(root + '/approved/manifest.json', { assets: [{
    unitId: 'unit-one', look: 'armor', image: 'pending-read.png', approval: { status: 'approved', by: 'owner' },
  }] })
  put('enemy/cyberpunk/index.json', { looks: [{ unitId: 'unit-one', look: 'armor', path: 'published.png' }] })
  const page = galleryPage(mounts, '/gallery/cyberpunk/bosses/unit-one', blank)!
  expect(page).toContain('src="/_gallery/media/work/cyberpunk/enemies/approved/pending-read.png"')
  expect(page).toContain('data-cover-alternatives="[{&quot;url&quot;:&quot;/_gallery/media/enemy/cyberpunk/published.png')
  expect(page.match(/<figure class="work">/g)).toHaveLength(1)
})

it('refreshes the indexed boss roster and falls back to cast files for an invalid index', () => {
  const { mounts, put } = fixture()
  const path = 'work/cyberpunk/enemies/cast'
  const record = path + '/tier-1/01-captain/unit/character.json'
  const cast = join(mounts.work, 'cyberpunk', 'enemies', 'cast')
  put(record, { id: 'unit-one', name: 'Unit One' })
  expect(writeEnemyRoster(cast)).toBe(1)
  put(record, { id: 'unit-one', name: 'Renamed Unit' })
  const roster = () => entries(mounts, universes[2], 'bosses')
  expect(roster()[0]?.name).toBe('Unit One')
  expect(writeEnemyRoster(cast)).toBe(1)
  expect(roster()[0]?.name).toBe('Renamed Unit')
  put(path + '/roster.json', { kind: 'enemy-cast-roster', schemaVersion: 1,
    characters: [{ id: 'wrong', name: 'Wrong', folder: '../outside' }] })
  expect(roster()[0]?.id).toBe('unit-one')
})


it('keeps Cyberpunk crew drafts out of the character gallery', () => {
  const { mounts, put } = fixture()
  const root = 'work/cyberpunk'
  const rider = `${root}/characters/rider-one`
  const page = '/gallery/cyberpunk/characters'
  put(`${root}/cast/roster.json`, { characters: [{ name: 'Rider One', record: '../characters/rider-one/character.json' }] })
  put(`${rider}/character.json`, { references: [{ kind: 'art', file: 'references/art.webp' }] })
  put(`${rider}/references/art.webp`)
  put(`${rider}/v001/images/street.png`)
  expect(galleryPage(mounts, page, blank)).not.toContain('<img')
  const pending = galleryPage(mounts, `${page}/rider-one`, blank)
  expect(pending).toContain('No approved looks yet')
  expect(pending).toContain('Open full-body baseline')
  expect(pending).not.toContain('<img')
  put(`${rider}/active-study.json`, { activeVersion: 'v001', ownerApproved: true })
  put(`${rider}/v001/manifest.json`, { fullBodyAssets: [
    { outfit: 'street', image: 'images/street.png', approval: { status: 'approved', by: 'owner' } },
    { outfit: 'quarters', image: 'images/quarters.png', approval: { status: 'pending-owner-review' } },
  ] })
  put(`${rider}/v001/images/quarters.png`)
  const approved = galleryPage(mounts, `${page}/rider-one`, blank)
  expect(approved).toContain('images/street.png')
  expect(approved).not.toContain('images/quarters.png')
})


it('resolves published portrait keys through the roster name when punctuation changes the key', () => {
  const { mounts, put } = fixture()
  put('work/farm-life/cast/roster.json', { characters: [
    { name: "Arden D'Or", tier: 'T1', record: '../characters/arden-d-or/character.json' },
  ] })
  put('art/universes/farm-life/portraits/index.json', {
    characters: [{ id: 'ardendor', name: 'Arden D’Or' }],
    bases: [{ id: 'spring-base', character: 'ardendor', outfit: 'spring', path: 'bases/spring.png' }],
    faces: [{ id: 'happy-face', path: 'faces/happy.png' }],
    states: [{ character: 'ardendor', base: 'spring-base', face: 'happy-face', expression: 'happy', at: { x: 2, y: 3 } }],
  })
  put('art/universes/farm-life/portraits/bases/spring.png')
  put('art/universes/farm-life/portraits/faces/happy.png')
  const album = galleryPage(mounts, '/gallery/farm-life/characters/arden-d-or', new URLSearchParams('view=expressions'))!
  expect(album).toContain('portraits/bases/spring.png')
  expect(album).toContain('"label":"Happy","face":"/_gallery/media/art/universes/farm-life/portraits/faces/happy.png"')
})


it('combines the boss splash catalogs while preserving shared and lieutenant scenes', () => {
  const { mounts, put } = fixture()
  for (const dir of ['enemies', 'enemies/casual', 'enemies/lieutenants']) {
    put(`work/cyberpunk/${dir}/cast/tier-1/01-captain/member/character.json`, { id: 'unit-one', name: 'Member' })
  }
  const scenes = ['seated-neutral', 'seated-relieved', 'seated-remorseful', 'standing-neutral']
  put('work/cyberpunk/enemies/casual/splash-art/manifest.json', { assets: scenes.map((scene) => ({
    id: scene, scene, unitId: 'unit-one', image: `${scene}.png`, approval: { status: 'approved' },
  })) })
  for (const scene of scenes) put(`work/cyberpunk/enemies/casual/splash-art/${scene}.png`)
  put('work/cyberpunk/enemies/splash-art/manifest.json', { assets: [{ scene: 'battle', unitId: 'unit-one', image: 'battle.png' }] })
  put('work/cyberpunk/enemies/splash-art/battle.png')
  put('work/cyberpunk/splash-art/manifest.json', { assets: [{ scene: 'shared', unitId: 'unit-one', image: 'shared.png' }] })
  put('work/cyberpunk/splash-art/shared.png')
  const files = (type: 'bosses' | 'lieutenants') => {
    const entry = entries(mounts, universes[2], type)[0]!
    return library(mounts, universes[2], type).files(entry, true).map(({ url }) => url.split('/').at(-1))
  }
  expect(files('bosses')).toEqual(['battle.png', ...scenes.map((scene) => `${scene}.png`), 'shared.png'])
  expect(files('lieutenants')).toEqual(['shared.png'])
  const page = galleryPage(mounts, '/gallery/cyberpunk/boss-allies/unit-one', new URLSearchParams('view=splash'))!
  for (const scene of scenes) expect(page).toContain(`${scene}.png`)
  expect(page).toContain('battle.png')
})


it('honors local splash removals when published copies remain and permits reselection', () => {
  const { mounts, put } = fixture()
  const manifest = 'work/farm-life/splash-art/manifest.json'
  const hash = 'a'.repeat(64)
  const retired = { character: 'Zoe & Vale', id: 'date-look-spring', outfit: 'spring', sourceBaseSha256: hash,
    sha256: 'retired-bytes', albumRemoval: { status: 'removed-from-album' } }
  const art = (outfit: string, name: string, sha256: string, character = 'Zoe & Vale') => ({
    kind: 'splash', id: 'date-look-' + outfit, path: 'images/' + name + '.png', character, outfit, sha256, sourceBaseSha256: hash,
  })
  const base = (outfit: string, character = 'Zoe & Vale') => ({
    outfit, character, path: 'images/outfit.png', sha256: hash, approvedOn: '2026-01-02', wardrobeRevision: 'farm-outfit-dates-v1',
  })
  const previousAssets = [retired, { character: 'Zoe & Vale', sha256: 'history-only' }]
  put(manifest, { assets: [], previousAssets })
  put('art/universes/farm-life/index.json', { looks: [
    art('spring', 'retired', 'retired-bytes'), art('summer', 'other', 'other-bytes'), art('fall', 'history', 'history-only'),
    art('spring', 'amber', 'retired-bytes', 'Amber Reed'),
    base('spring'), base('summer'), base('fall'), base('spring', 'Amber Reed'),
  ] })
  for (const name of ['retired', 'other', 'history', 'amber', 'outfit']) put('art/universes/farm-life/images/' + name + '.png')
  const route = '/gallery/farm-life/characters/zoe-vale'
  const splash = galleryPage(mounts, route, new URLSearchParams('view=splash'))!
  expect(splash).not.toContain('images/retired.png')
  expect(splash).toContain('images/other.png')
  expect(splash).toContain('images/history.png')
  expect(galleryPage(mounts, '/gallery/farm-life/characters/amber-reed', new URLSearchParams('view=splash'))).toContain('images/amber.png')
  expect(galleryPage(mounts, route, blank)).toContain('images/outfit.png')

  put('work/farm-life/splash-art/restored.png')
  put(manifest, { assets: [{ ...retired, image: 'restored.png', approval: { status: 'approved', by: 'owner', imageSha256: retired.sha256 } }], previousAssets })
  const restored = galleryPage(mounts, route, new URLSearchParams('view=splash'))!
  expect(restored).toContain('splash-art/restored.png')
  expect(restored).not.toContain('images/retired.png')
})

it('honors a wardrobe removal when an earlier approved study still supplies the same image', () => {
  const { mounts, put } = fixture()
  const root = 'work/cyberpunk'
  const retired = { id: 'pilot-street', character: 'Pilot', outfit: 'street', sha256: 'retired-look', approval: { status: 'approved' } }
  put(`${root}/cast/roster.json`, { characters: [{ name: 'Pilot', record: '../characters/pilot/character.json' }] })
  put(`${root}/characters/pilot/character.json`, { id: 'pilot', name: 'Pilot' })
  put(`${root}/characters/pilot/v004/manifest.json`, { fullBodyAssets: [{ ...retired, image: 'old.png' }] })
  put(`${root}/characters/pilot/v004/old.png`)
  put(`${root}/approved/manifest.json`, {
    assets: [{ ...retired, image: 'restored.png', sha256: 'restored-look' }],
    previousAssets: [{ ...retired, albumRemoval: { status: 'removed-from-album' } }],
  })
  put(`${root}/approved/restored.png`)
  const page = galleryPage(mounts, '/gallery/cyberpunk/characters/pilot', blank)!
  expect(page).toContain('approved/restored.png')
  expect(page).not.toContain('v004/old.png')
})



it('shows Farm date splashes in recorded order with one entry per fresh outfit', () => {
  const { mounts, put } = fixture()
  const root = 'work/farm-life/splash-art'
  const sourceBaseSha256 = 'a'.repeat(64)
  const approval = (imageSha256: string) => ({ by: 'owner', status: 'approved', imageSha256 })
  const outfits = ['winter', 'spring', 'fall', 'summer']
  const scenes = outfits.map((outfit, index) => {
    const order = [4, 1, 3, 2][index]
    const sha256 = outfit
    return { id: 'date-look-' + outfit, outfit, shortId: 'S0' + order, order, image: outfit + '.png',
      title: outfit, character: 'Zoe & Vale', sourceBaseSha256, sha256, approval: approval(sha256) }
  })
  put('work/farm-life/approved/manifest.json', { assets: outfits.map(outfit => ({
    outfit, character: 'Zoe & Vale', sha256: sourceBaseSha256, wardrobeRevision: 'farm-outfit-dates-v1', approval: approval(sourceBaseSha256),
  })) })
  put(root + '/manifest.json', { assets: [...scenes, { ...scenes[0], id: 'greeting' }] })
  for (const scene of scenes) put(root + '/' + scene.image)
  const entry = entries(mounts, universes[1], 'characters')[0]!
  const files = library(mounts, universes[1], 'characters').files(entry, true)
  expect(files.map(file => file.label)).toEqual(['S01 · spring', 'S02 · summer', 'S03 · fall', 'S04 · winter'])
  expect(files.map(file => file.url.split('/').at(-1))).toEqual(['spring.png', 'summer.png', 'fall.png', 'winter.png'])
  const page = galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams('view=splash'))!
  expect(page.indexOf('S01 · spring')).toBeLessThan(page.indexOf('S04 · winter'))
  expect(page.match(/<figure class="work"/g)).toHaveLength(4)
})
