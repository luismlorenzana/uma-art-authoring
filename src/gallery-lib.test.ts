import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { entries, franchiseGalleryBoards, library, mediaFile, mediaFileAsync, universes, writeEnemyRoster, type Mounts } from './gallery-data.js'
import { bossAlbumRedirect, galleryPage, renderGalleryPage } from './gallery-pages.js'
import { fileFor, fileForAsync, relocatedReviewRedirect, typeOf } from './gallery-lib.js'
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

it('serves canonical roster media and saved URLs without junctions or access to shared work', async () => {
  const { mounts, put } = fixture()
  mounts.work = dirname(mounts.work)
  const roster = 'uma-farm/roster'
  const file = 'approved/frame.png'
  const source = roster + '/' + file
  const saved = '/farm-life/' + file
  put(source)
  put('uma-farm/work/frame.png')
  put('uma-farm/roster/approved/frame.private.png')
  put('uma-cyberpunk/roster/categories/weapons/frame.png')
  put('authoring/character-universes/publication-flag.js', 'export {}')
  const expected = realpathSync(join(mounts.work, source))
  expect(fileFor(mounts.work, '/' + source)).toBe(expected)
  expect(await fileForAsync(mounts.work, saved)).toBe(expected)
  expect(await mediaFileAsync(mounts.work, ['farm-life', 'approved', 'frame.png'])).toBe(expected)
  expect(await fileForAsync(mounts.work, '/publication-flag.js')).toContain('publication-flag.js')
  expect(await fileForAsync(mounts.work, '/uma-farm/publication-flag.js')).toBe(fileFor(mounts.work, '/publication-flag.js'))
  expect(fileFor(mounts.work, '/uma-farm/work/frame.png')).toBeNull()
  expect(fileFor(mounts.work, '/farm-life/approved/frame.private.png')).toBeNull()
  expect(fileFor(mounts.work, '/cyberpunk/categories/weapons/frame.png')).toBeNull()
  expect(fileFor(mounts.work, '/uma-cyberpunk/roster/categories/weapons/frame.png')).toBeNull()
  const mode = process.platform === 'win32' ? 'junction' : 'dir'
  symlinkSync(join(mounts.work, 'uma-farm/work'), join(mounts.work, roster, 'redirect'), mode)
  expect(await fileForAsync(mounts.work, '/farm-life/redirect/frame.png')).toBeNull()
})

it('serves Cyberpunk guest-cast reviews separately from the actual enemy board', async () => {
  const { mounts, put } = fixture()
  mounts.work = dirname(mounts.work)
  const cast = '/uma-cyberpunk/roster/guest-cast'
  const review = '/cast/tier-1/01-captain/guest/v001/review.html'
  const image = review.replace('review.html', 'frame.png')
  const former = '/cyberpunk/enemies'
  const actual = '/uma-cyberpunk/enemies/authoring/index.json'
  put(cast.slice(1) + review, 'guest review')
  put(cast.slice(1) + image)
  put(actual.slice(1), {})
  await expect(relocatedReviewRedirect(mounts.work, former + review)).resolves.toBe(cast + review)
  expect(fileFor(mounts.work, former + image)).toBe(fileFor(mounts.work, cast + image))
  expect(fileFor(mounts.work, actual)).toBe(realpathSync(join(mounts.work, actual.slice(1))))
  expect(fileFor(mounts.work, former + '/authoring/index.json')).toBeNull()
})

it('keeps official and DLC rosters separate in all three games and resolves saved actor URLs', async () => {
  const { mounts, put } = fixture()
  mounts.work = dirname(mounts.work)
  const boards = ['uma', 'gen', 'hsr', 'wuwa', 'zzz'].map(id => ({
    id, label: id.toUpperCase(), members: [1, 2, 3, 4].flatMap(tier => Array.from({ length: 10 }, (_, i) => {
      const identity = id + '-' + tier + '-' + (i + 1)
      return { identity, key: identity, name: identity, tier: 'T' + tier, spot: i + 1, folder: 'actors/' + identity, album: 'franchise' }
    })),
  }))
  const dlc = { identity: 'uma-demo', key: 'uma-demo', name: 'Demo', tier: 'T5', spot: 1, folder: 'actors/uma-demo', album: 'franchise' }
  for (const [i, id] of ['uma-quest', 'uma-farm', 'uma-cyberpunk'].entries()) {
    const home = id + '/roster/'
    put(home + 'ranker/character-index.json', { kind: 'ranker-albums', schemaVersion: 1, franchiseRevision: 9, actorLayout: 'stable-id',
      officialBoards: boards, dlcBoards: [{ id: 'uma', members: [dlc] }], roleAlbums: {} })
    put(home + 'ranker/saved-links.json', { schemaVersion: 1, kind: 'saved-character-album-links', paths: { 'characters/demo': 'actors/uma-demo' } })
    put(home + 'actors/uma-demo/v001/review.html', 'review')
    const core = franchiseGalleryBoards(mounts, universes[i]!).flatMap(board => board.members)
    expect(core).toHaveLength(200)
    const all = franchiseGalleryBoards(mounts, universes[i]!, true).flatMap(board => board.members)
    expect(all).toHaveLength(201)
    expect(all.find(member => member.identity === dlc.identity)?.folder).toBe(join(mounts.work, home, 'actors/uma-demo'))
    await expect(relocatedReviewRedirect(mounts.work, '/' + home + 'characters/demo/v001/review.html'))
      .resolves.toBe('/' + home + 'actors/uma-demo/v001/review.html')
  }
})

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

it('keeps fixed Farm Base Art numbers while retiring Kimono and Night Dress locally', async () => {
  const { mounts, put } = fixture()
  const farm = universes.find(u => u.slug === 'farm-life')!
  const folder = 'work/farm-life/characters/zoe-vale/v001'
  const local = ['wedding', 'magical-transformation-var02', 'swimsuit', 'dinner', 'kimono', 'garden-party',
    'farm-work', 'winter', 'magical-transformation-var01', 'fall', 'spring']
  put(folder + '/manifest.json', { fullBodyAssets: [
    { outfit: 'pajamas-1', image: 'other.png', title: 'Pajamas 1', ownerApproved: true },
    { id: 'zoe-vale-pajamas', outfit: 'pajamas', image: 'pajamas.png', title: 'Pajamas', ownerApproved: true },
    ...local.map(outfit => ({ outfit, image: outfit + '.png', ownerApproved: true })),
  ], assets: ['spring', 'kimono', 'dinner'].map(outfit => ({ outfit, base: outfit + '.png' })) })
  put(folder + '/splash-art/manifest.json', { assets: [
    { scene: 'spring-scene', outfit: 'spring', title: 'Spring scene', image: 'spring.png', ownerApproved: true },
    { id: 'zoe-vale-pajamas-bedroom-recline', scene: 'pajamas-bedroom-recline', outfit: 'pajamas',
      title: 'Pajamas · Bedroom Recline', image: 'pajamas-bedroom-recline.png', ownerApproved: true },
    { scene: 'quiet-evening', outfit: 'pajamas', title: 'Old night scene', image: 'quiet-evening.png', ownerApproved: true },
    { scene: 'dinner-garden-date', outfit: 'dinner', title: 'Orchard bench', image: 'old-dinner.png', ownerApproved: true },
    { scene: 'kimono-confession', title: 'Confession scene', image: 'old-kimono.png', ownerApproved: true },
  ] })
  for (const image of ['spring', 'pajamas-bedroom-recline', 'quiet-evening', 'old-dinner', 'old-kimono']) put(folder + '/splash-art/' + image + '.png')
  put('work/farm-life/characters/zoe-vale/active-study.json', { activeVersion: 'v001' })
  for (const image of [...local, 'other', 'pajamas']) put(folder + '/' + image + '.png')
  put('art/universes/farm-life/index.json', { looks: [
    { id: 'zoe-and-vale-summer', character: 'Zoe & Vale', outfit: 'summer', path: 'images/summer.webp' },
  ] })
  put('art/universes/farm-life/images/summer.webp')
  put('work/farm-life/characters/amber-reed/v001/full-body/winter.png')

  const page = galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', blank)!
  expect([...page.matchAll(/<section class="album-group"><h2>([^<]+)<\/h2>/g)].map(([, heading]) => heading))
    .toEqual(['Seasonal Outfits', 'Date Outfits', 'Combat', 'Other Base Art'])
  const captions = [...page.matchAll(/<figcaption><strong>([^<]+)<\/strong><span data-cover-status>/g)].map(match => match[1])
  expect(captions).toEqual([
    'Spring', 'Summer', 'Fall', 'Winter', 'Pajamas', 'Swimsuit', 'Farm Work', 'Garden Party',
    'Magical Girl', 'Magical Girl Awakened', 'Wedding',
  ])
  const group = (name: string) => page.match(new RegExp(`<h2>${name}</h2>(.*?)</section>`, 's'))?.[1]
  expect(group('Seasonal Outfits')).toContain('<strong>Spring</strong>')
  expect(group('Combat')).toContain('<strong>Magical Girl</strong>')
  expect(group('Combat')).toContain('<strong>Magical Girl Awakened</strong>')
  expect(group('Combat')).not.toContain('Swimsuit')
  expect(group('Date Outfits')).toContain('<strong>Farm Work</strong>')
  expect(group('Date Outfits')).toContain('<strong>Garden Party</strong>')
  expect(group('Date Outfits')).toContain('<strong>Swimsuit</strong>')
  expect(group('Date Outfits')).toContain('<strong>Pajamas</strong>')
  expect(group('Other Base Art')).toContain('<strong>Wedding</strong>')
  expect(group('Other Base Art')).not.toContain('Pajamas')
  expect(page).not.toContain('pajamas-bedroom-recline.png')
  expect(page).not.toMatch(/<a[^>]+>Pajamas<\/a>/)
  expect(page).not.toContain('Pajamas 1')
  expect(page).not.toMatch(/\/v001\/(dinner|kimono)\.png/)
  const [zoe] = entries(mounts, farm, 'characters')
  const albums = library(mounts, farm, 'characters')
  expect(albums.files(zoe!).find(file => file.outfit === 'spring')?.baseArtNumber).toBe(1)
  expect(await albums.wardrobeLook(zoe!, 'dinner')).toBeUndefined()
  expect(await albums.wardrobeLook(zoe!, 'kimono')).toBeUndefined()
  expect(albums.portraits(zoe!).map(portrait => portrait.label)).toEqual(['Spring'])
  expect(albums.files(zoe!, true).map(file => file.label)).toEqual(['Spring scene', 'Pajamas · Bedroom Recline'])
  const legacyPajamas = galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams({ view: 'pajamas' }))
  expect(legacyPajamas).toContain('<h2>Date Outfits</h2>')
  expect(fileFor(mounts.work, '/farm-life/characters/zoe-vale/v001/dinner.png')).toBeTruthy()
  const partial = galleryPage(mounts, '/gallery/farm-life/characters/amber-reed', blank)
  expect(partial).toContain('<strong>Winter</strong>')
  expect(partial).not.toContain('<strong>Spring</strong>')
})

it('reads Winter, Farm Work, and Wedding metadata from their selected album assets', async () => {
  const { mounts, put } = fixture()
  const farm = universes.find(u => u.slug === 'farm-life')!
  const albums = library(mounts, farm, 'characters')
  const [zoe] = entries(mounts, farm, 'characters')
  const folder = 'work/farm-life/characters/zoe-vale'
  const legacy = { variantId: 'VAR01', fitSha256: 'a'.repeat(64) }
  const winter = { variantId: 'UMAVAR03', fitSha256: 'b'.repeat(64) }
  const work = { variantId: 'VAR02', fitSha256: 'c'.repeat(64) }
  const wedding = { variantId: 'VAR04', fitSha256: 'e'.repeat(64) }
  const outfits = [
    { outfit: 'winter', winterStyle: winter, gardenPartyStyle: legacy },
    { outfit: 'farm-work', farmWorkStyle: work, gardenPartyStyle: legacy },
    { outfit: 'wedding', weddingStyle: wedding, gardenPartyStyle: legacy },
  ]
  put(folder + '/active-study.json', { activeVersion: 'v001' })
  put(folder + '/v001/manifest.json', { fullBodyAssets: outfits.map(asset => ({
    ...asset, id: asset.outfit, image: asset.outfit + '.png',
    sha256: 'd'.repeat(64), approval: { status: 'approved', by: 'owner', imageSha256: 'd'.repeat(64) },
  })) })
  for (const { outfit } of outfits) put(folder + '/v001/' + outfit + '.png')

  for (const [outfit, style] of [['winter', winter], ['farm-work', work], ['wedding', wedding]] as const) {
    expect((await albums.wardrobeLook(zoe!, outfit))?.wardrobeSelection).toEqual({
      ...style, assetId: outfit, sha256: 'd'.repeat(64), approvedSha256: 'd'.repeat(64),
    })
  }
})

it('shows only selected Farm outfit images from Tier 1–4 on each board review', async () => {
  const { mounts, put } = fixture()
  const member = (key: string, name: string, tier: string, spot: number) =>
    ({ identity: key, key, name, tier, spot, folder: `characters/${key}`, album: 'characters' })
  put('work/farm-life/cast/ranker-albums.json', {
    schemaVersion: 1, kind: 'ranker-albums', revision: 5,
    franchiseBoards: [
      { id: 'uma', label: 'UMA', members: [member('amber-reed', 'Amber Reed', 'T1', 2),
        member('zoe-vale', 'Zoe & Vale', 'T1', 1), member('dlc-actor', 'DLC Actor', 'T6', 1)] },
      { id: 'gen', label: 'GEN', members: [{ ...member('guest', 'Guest', 'T5', 1), folder: 'franchise-cast/guest', album: 'franchise' }] },
    ],
  })
  const local = 'work/farm-life/characters/zoe-vale'
  const seasons = ['spring', 'summer', 'fall', 'winter']
  put(local + '/active-study.json', { activeVersion: 'v001' })
  put(local + '/v001/manifest.json', { fullBodyAssets: [
    { outfit: 'farm-work', image: 'work.png', ownerApproved: true },
    { outfit: 'kimono', image: 'kimono.png', ownerApproved: true },
    { outfit: 'garden-party', image: 'garden.png', title: 'Evening in the orchard', ownerApproved: true },
    { outfit: 'dinner', image: 'draft.png' },
    { outfit: 'wedding', image: 'hidden.private.png', ownerApproved: true },
    ...seasons.map(outfit => ({ outfit, image: `${outfit}-selected.png`, ownerApproved: true })),
  ] })
  for (const filename of ['work.png', 'kimono.png', 'garden.png', 'draft.png', 'hidden.private.png']) put(`${local}/v001/${filename}`)
  for (const season of seasons) put(`${local}/v001/${season}-selected.png`)
  put(local + '/v002/manifest.json', { fullBodyAssets: [{ outfit: 'garden-party', image: 'later.png', ownerApproved: true }] })
  put(local + '/v002/later.png')
  const anniversary = 'work/farm-life/categories/wedding-anniversary-outfits/characters/zoe-vale'
  put(anniversary + '/active-study.json', { activeVersion: 'v001' })
  put(anniversary + '/v001/manifest.json', { fullBodyAssets: [
    { id: 'zoe-an01', outfit: 'an01', image: 'anniversary-one.png', title: 'AN01 · Orchard', ownerApproved: true },
    { id: 'zoe-an02', outfit: 'wedding-anniversary-2', image: 'anniversary-two.png', ownerApproved: true },
  ] })
  put(anniversary + '/v001/anniversary-one.png')
  put(anniversary + '/v001/anniversary-two.png')
  put('art/universes/farm-life/index.json', {
    looks: [{ character: 'Zoe & Vale', outfit: 'dinner', path: 'images/dinner.png' }],
  })
  put('art/universes/farm-life/images/dinner.png')
  const folder = '/character-art/uma-farm/outfit-reviews/'
  const page = (outfit: string, board = 'uma') => renderGalleryPage(mounts, folder + outfit, new URLSearchParams({ board }))
  const [farmWork, kimono, garden, dinner, wedding, swimsuit, night, nightTwo] = await Promise.all([
    page('farm-work'), page('kimono'), page('garden-party'), page('dinner'), page('wedding'), page('swimsuit', 'gen'),
    page('wedding-anniversary-1'), page('wedding-anniversary-2'),
  ])
  expect(farmWork).toContain('Farm Work outfit rework')
  expect(farmWork).toContain('/v001/work.png')
  expect(farmWork).toContain('farm-work?board=uma" aria-current="page"')
  expect(farmWork).not.toContain('/v001/garden.png')
  expect(kimono).toContain('Kimono outfit rework')
  expect(kimono).toContain('Retired outfit')
  expect(kimono).not.toContain('/v001/kimono.png')
  expect(kimono).not.toContain('/v001/work.png')
  expect(garden).toContain('2 characters · 1 outfit available')
  expect(garden!.indexOf('Zoe &amp; Vale')).toBeLessThan(garden!.indexOf('Amber Reed'))
  expect(garden).toContain('garden.png')
  expect(garden).toContain('Outfit unavailable')
  expect(garden).not.toMatch(/later\.png|DLC Actor|>Guest</)
  for (const board of ['uma', 'gen', 'hsr', 'wuwa', 'zzz']) expect(garden).toContain(`garden-party?board=${board}`)
  expect(dinner).toContain('Retired outfit')
  expect(dinner).not.toContain('images/dinner.png')
  expect(dinner).not.toContain('draft.png')
  expect(wedding).not.toContain('hidden.private.png')
  expect(night).toBeNull()
  expect(nightTwo).toBeNull()
  expect(swimsuit).not.toContain('/character-art/uma-farm/gen/guest')
  expect(swimsuit).toContain('No Tier 1–4 placements found for this board.')
  expect(swimsuit).toContain('wedding?board=gen')
  const farmHome = galleryPage(mounts, '/character-art/uma-farm', blank)
  expect(farmHome).not.toMatch(/outfit-reviews\/(kimono|dinner)["?]/)
  for (const season of seasons) {
    expect(farmHome).toContain(`href="${folder}${season}"`)
    const seasonal = await page(season)
    expect(seasonal).toContain('2 characters · 1 outfit available')
    expect(seasonal).toContain(`/v001/${season}-selected.png`)
    expect(seasonal).toContain(`href="${folder}${season}?board=uma" aria-current="page"`)
    for (const board of ['uma', 'gen', 'hsr', 'wuwa', 'zzz']) expect(seasonal).toContain(`${season}?board=${board}`)
    for (const other of seasons.filter(outfit => outfit !== season)) expect(seasonal).not.toContain(`${other}-selected.png`)
  }
  const seasonalGen = await page('winter', 'gen')
  expect(seasonalGen).not.toContain('/character-art/uma-farm/gen/guest')
  expect(seasonalGen).toContain('spring?board=gen')
  expect(seasonalGen).not.toContain('winter-selected.png')
})

it('renders each outfit trial inline on its board review and verifies candidate hashes', async () => {
  const { mounts, put } = fixture()
  const lead = { identity: 'zoe-vale', key: 'zoe-vale', name: 'Zoe & Vale', tier: 'T1', spot: 1,
    folder: 'characters/zoe-vale', album: 'characters' }
  const pattern = { ...lead, identity: 'amber-reed', key: 'amber-reed', name: 'Amber Reed', folder: 'characters/amber-reed' }
  const second = { ...lead, identity: 'second-lead', key: 'second-lead', name: 'Second Lead', folder: 'characters/second-lead', spot: 2 }
  put('work/farm-life/cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', revision: 1,
    franchiseBoards: [{ id: 'uma', label: 'UMA', members: [lead, second] }, { id: 'gen', label: 'GEN', members: [pattern] }] })
  const review = 'work/farm-life/outfit-reviews/garden-party'
  const candidate = review + '/v001/candidate'
  const current = 'farm-life/approved/current.png', donor = 'farm-life/approved/pattern.png'
  const published = 'universes/farm-life/images/second.webp'
  const bytes = 'invented draft fixture'
  put('work/' + current)
  put('work/' + donor)
  put('art/' + published)
  put(review + '/active-review.json', { schemaVersion: 1, version: 'v002', boardVersions: { uma: 'v001' } })
  put(candidate + '/trial.png', bytes)
  put(candidate + '/trial-two.png', bytes)
  put(candidate + '/alternate.png', bytes)
  put(candidate + '/alternate-unverified.png', 'different fixture bytes')
  put(candidate + '/manifest.json', { schemaVersion: 1, outfit: 'garden-party', trials: [{
    board: 'uma', actorId: lead.identity, patternBoard: 'gen', patternActorId: pattern.identity,
    current: { path: current }, pattern: { path: donor }, variantId: 'VAR03', prompt: 'Compare <draft>',
    candidate: { image: 'trial.png', sha256: createHash('sha256').update(bytes).digest('hex') },
    alternates: [
      { label: 'A · Wrap & fold', candidate: { image: 'alternate.png', sha256: createHash('sha256').update(bytes).digest('hex') } },
      { label: 'B · Unverified', candidate: { image: 'alternate-unverified.png', sha256: createHash('sha256').update(bytes).digest('hex') } },
    ],
  }, {
    board: 'uma', actorId: second.identity, patternBoard: 'gen', patternActorId: pattern.identity,
    current: { mount: 'art', path: published }, pattern: { path: donor }, label: 'Bell-sleeve wrap',
    variantId: 'UMAVAR02', variantStatus: 'approved',
    candidate: { image: 'trial-two.png', sha256: createHash('sha256').update(bytes).digest('hex') },
  }] })
  const defaultCandidate = review + '/v002/candidate'
  put(defaultCandidate + '/gen-trial.png', bytes)
  put(defaultCandidate + '/manifest.json', { schemaVersion: 1, outfit: 'garden-party', trials: [{
    board: 'gen', actorId: pattern.identity, patternBoard: 'gen', patternActorId: pattern.identity,
    current: { path: donor }, pattern: { path: donor }, variantId: 'GENVAR01',
    candidate: { image: 'gen-trial.png', sha256: createHash('sha256').update(bytes).digest('hex') },
  }] })
  const path = '/character-art/uma-farm/outfit-reviews/garden-party'
  const page = (board: string) => renderGalleryPage(mounts, path, new URLSearchParams({ board }))
  const reviewPage = await page('uma')
  expect(reviewPage).toContain('Trial · awaiting review')
  expect(reviewPage).toContain('Variant approved')
  expect(reviewPage).toContain('trial.png')
  expect(reviewPage).toContain('trial-two.png')
  expect(reviewPage).toContain('Alternate trials')
  expect(reviewPage).toContain('A · Wrap &amp; fold')
  expect(reviewPage).toContain('/v001/candidate/alternate.png')
  expect(reviewPage).not.toContain('alternate-unverified.png')
  expect(reviewPage).toContain('/_gallery/media/art/' + published)
  expect(reviewPage).toContain('<strong>VAR03</strong>')
  expect(reviewPage).toContain('<strong>UMAVAR02</strong> · Bell-sleeve wrap')
  expect(reviewPage).toContain('Tier 1 · 2 trials')
  expect(reviewPage!.indexOf('actor-zoe-vale')).toBeLessThan(reviewPage!.indexOf('actor-second-lead'))
  expect(reviewPage).not.toContain('Compare &lt;draft&gt;')
  const genPage = await page('gen')
  expect(genPage).not.toContain('/v001/candidate/')
  expect(genPage).toContain('/v002/candidate/gen-trial.png')
  expect(genPage).toContain('<strong>GENVAR01</strong>')
  expect(galleryPage(mounts, '/character-art/uma-farm/uma/zoe-vale', blank)).not.toContain('trial.png')
  put(candidate + '/trial.png', 'changed draft fixture')
  expect(await page('uma')).not.toContain('trial.png')
})

it('shows compact Kimono candidates in slot order for the selected tier and board', async () => {
  const { mounts, put } = fixture()
  const member = (identity: string, spot: number, tier = 'T1') => ({
    identity, key: identity, name: identity, tier, spot, folder: `characters/${identity}`, album: 'characters',
  })
  const tierOne = Array.from({ length: 10 }, (_, i) => member(`wearer-${i + 1}`, i + 1))
  const later = member('later-tier', 1, 'T2')
  const thirdTier = member('third-tier', 1, 'T3')
  const fourthTier = member('fourth-tier', 1, 'T4')
  const fifthTier = member('fifth-tier', 1, 'T5')
  const otherBoard = member('other-board', 1)
  put('work/farm-life/cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', franchiseBoards: [
    { id: 'uma', label: 'UMA', members: [later, thirdTier, fourthTier, fifthTier, ...tierOne.slice().reverse()] },
    { id: 'gen', label: 'GEN', members: [otherBoard] },
  ] })
  const review = 'work/farm-life/outfit-reviews/kimono'
  const candidateDir = `${review}/v001/candidate`
  const comparison = 'farm-life/approved/old-kimono.png'
  put('work/' + comparison)
  put(`${review}/active-review.json`, { schemaVersion: 1, boardVersions: { uma: 'v001', gen: 'v001' },
    tierBoardVersions: { T2: { uma: 'v002' }, T3: { uma: 'v003' }, T4: { uma: 'v004' }, T5: { uma: 'v005' } } })
  const trials = [...tierOne, later, otherBoard].map(entry => {
    const image = `${entry.identity}.png`, bytes = `invented ${image}`
    put(`${candidateDir}/${image}`, bytes)
    return { actorId: entry.identity, board: entry === otherBoard ? 'gen' : 'uma', patternBoard: 'uma',
      patternActorId: tierOne[0]!.identity, current: { path: comparison }, pattern: { path: comparison },
      variantId: 'VAR01', candidate: { image, sha256: createHash('sha256').update(bytes).digest('hex') } }
  })
  put(`${candidateDir}/manifest.json`, { schemaVersion: 1, outfit: 'kimono', trials })
  const nextCandidateDir = `${review}/v002/candidate`
  const updated = 'later-tier-updated.png'
  const updatedBytes = 'invented updated Tier 2 fixture'
  put(`${nextCandidateDir}/${updated}`, updatedBytes)
  put(`${nextCandidateDir}/manifest.json`, { schemaVersion: 1, outfit: 'kimono', trials: [{
    ...trials.find(trial => trial.actorId === later.identity),
    candidate: { image: updated, sha256: createHash('sha256').update(updatedBytes).digest('hex') },
  }] })
  const thirdCandidateDir = `${review}/v003/candidate`
  const thirdImage = 'third-tier.png', thirdBytes = 'invented Tier 3 fixture'
  put(`${thirdCandidateDir}/${thirdImage}`, thirdBytes)
  put(`${thirdCandidateDir}/manifest.json`, { schemaVersion: 1, outfit: 'kimono', trials: [{
    ...trials[0], actorId: thirdTier.identity,
    candidate: { image: thirdImage, sha256: createHash('sha256').update(thirdBytes).digest('hex') },
  }] })
  const fourthCandidateDir = `${review}/v004/candidate`
  const fourthImage = 'fourth-tier.png', fourthBytes = 'invented Tier 4 fixture'
  put(`${fourthCandidateDir}/${fourthImage}`, fourthBytes)
  put(`${fourthCandidateDir}/manifest.json`, { schemaVersion: 1, outfit: 'kimono', trials: [{
    ...trials[0], actorId: fourthTier.identity,
    candidate: { image: fourthImage, sha256: createHash('sha256').update(fourthBytes).digest('hex') },
  }] })
  const fifthCandidateDir = `${review}/v005/candidate`
  const fifthImage = 'fifth-tier.png', fifthBytes = 'invented Tier 5 fixture'
  put(`${fifthCandidateDir}/${fifthImage}`, fifthBytes)
  put(`${fifthCandidateDir}/manifest.json`, { schemaVersion: 1, outfit: 'kimono', trials: [{
    ...trials[0], actorId: fifthTier.identity,
    candidate: { image: fifthImage, sha256: createHash('sha256').update(fifthBytes).digest('hex') },
  }] })
  const reviewRoot = '/character-art/uma-farm/outfit-reviews'
  const compact = (board = 'uma', tier = 1) => renderGalleryPage(mounts, `${reviewRoot}/tier-${tier}/kimono`, new URLSearchParams({ board }))
  const [page, full] = await Promise.all([compact(), renderGalleryPage(mounts, `${reviewRoot}/kimono`, blank)])
  expect(full).toContain(`href="${reviewRoot}/tier-1/kimono"`)
  expect(full).toContain(`href="${reviewRoot}/tier-2/kimono"`)
  expect(full).toContain(`href="${reviewRoot}/tier-3/kimono"`)
  expect(full).toContain(`href="${reviewRoot}/tier-4/kimono"`)
  expect(full).toContain(`/v002/candidate/${updated}`)
  expect(full).toContain(`/v003/candidate/${thirdImage}`)
  expect(full).toContain(`/v004/candidate/${fourthImage}`)
  expect(full).not.toContain('/v001/candidate/later-tier.png')
  expect(full).not.toContain(`href="${reviewRoot}/tier-5/kimono"`)
  expect(full).not.toContain(`/v005/candidate/${fifthImage}`)
  expect(page).toContain('Kimono · Tier 1 UMA')
  expect([...page!.matchAll(/<img src="[^"]*\/candidate\/([^"]+)"/g)].map(match => match[1]))
    .toEqual(tierOne.map(entry => `${entry.identity}.png`))
  expect(page).not.toMatch(/old-kimono\.png|later-tier\.png|other-board\.png/)
  const gen = await compact('gen')
  expect(gen).toContain('Kimono · Tier 1 GEN')
  expect(gen).toContain('kimono?board=gen" aria-current="page">GEN')
  expect([...gen!.matchAll(/<img src="[^"]*\/candidate\/([^"]+)"/g)].map(match => match[1])).toEqual(['other-board.png'])
  expect(gen).toContain('kimono?board=gen#actor-other-board')
  const second = await compact('uma', 2)
  expect(second).toContain('Kimono · Tier 2 UMA')
  expect([...second!.matchAll(/<img src="[^"]*\/candidate\/([^"]+)"/g)].map(match => match[1])).toEqual([updated])
  const third = await compact('uma', 3)
  expect(third).toContain('Kimono · Tier 3 UMA')
  expect([...third!.matchAll(/<img src="[^"]*\/candidate\/([^"]+)"/g)].map(match => match[1])).toEqual([thirdImage])
  const fourth = await compact('uma', 4)
  expect(fourth).toContain('Kimono · Tier 4 UMA')
  expect([...fourth!.matchAll(/<img src="[^"]*\/candidate\/([^"]+)"/g)].map(match => match[1])).toEqual([fourthImage])
  expect(await compact('uma', 5)).toBeNull()
  put(`${candidateDir}/wearer-2.png`, 'changed fixture')
  expect(await compact()).not.toContain('wearer-2.png')
})

it('shows only the active Wedding candidates in the compact tier lineup', async () => {
  const { mounts, put } = fixture()
  const member = (identity: string, spot: number, tier = 'T2') => ({
    identity, key: identity, name: identity, tier, spot, folder: `characters/${identity}`, album: 'characters',
  })
  put('work/farm-life/cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', franchiseBoards: [
    { id: 'uma', label: 'UMA', members: [member('second', 2), member('first', 1), member('prior-tier', 1, 'T1')] },
    { id: 'gen', label: 'GEN', members: [member('other-board', 1)] },
  ] })
  const root = 'work/farm-life/outfit-reviews/wedding'
  put(`${root}/active-review.json`, { schemaVersion: 1, tierBoardVersions: { T2: { uma: 'v003', gen: 'v003' } } })
  const trials = [
    ['second', 'uma', 'VAR02'], ['other-board', 'gen', 'VAR01'], ['prior-tier', 'uma', 'VAR01'], ['first', 'uma', 'VAR01'],
  ].map(([actorId, board, variantId]) => {
    const image = `${actorId}.png`, bytes = `invented Wedding candidate for ${actorId}`
    put(`${root}/v003/candidate/${image}`, bytes)
    return { actorId, board, variantId, candidate: { image, sha256: createHash('sha256').update(bytes).digest('hex') } }
  })
  put(`${root}/v003/candidate/manifest.json`, { schemaVersion: 1, outfit: 'wedding', version: 'v003', trials })
  const path = '/character-art/uma-farm/outfit-reviews/tier-2/wedding'
  const images = (page: string | null) => [...page!.matchAll(/<img src="[^"]*\/candidate\/([^"]+)"/g)].map(match => match[1])
  const [all, gen] = await Promise.all([
    renderGalleryPage(mounts, path, blank), renderGalleryPage(mounts, path, new URLSearchParams({ board: 'gen' })),
  ])
  expect(images(all)).toEqual(['first.png', 'second.png', 'other-board.png'])
  expect(all).toContain('second · Wedding VAR02')
  expect(all).toContain(`href="${path}" aria-current="page">All groups`)
  expect(images(gen)).toEqual(['other-board.png'])
  expect(gen).toContain('wedding?board=gen#actor-other-board')
  expect(gen).not.toContain('Current outfit')
})

it('pairs Spring and Summer studies under the same Spring review card', async () => {
  const { mounts, put } = fixture()
  const member = { identity: 'zoe-vale', key: 'zoe-vale', name: 'Zoe & Vale', tier: 'T1', spot: 1,
    folder: 'characters/zoe-vale', album: 'characters' }
  put('work/farm-life/cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', revision: 1,
    franchiseBoards: [{ id: 'uma', label: 'UMA', members: [member] }] })
  const fit = 'farm-life/approved/fit.png'
  put('work/' + fit)
  for (const season of ['spring', 'summer']) {
    const dir = `work/farm-life/outfit-reviews/${season}`
    const current = `farm-life/approved/current-${season}.png`
    const image = `${season}-trial.png`
    const bytes = `invented ${season} trial`
    put('work/' + current)
    put(`${dir}/active-review.json`, { schemaVersion: 1, boardVersions: { uma: 'v001' } })
    put(`${dir}/v001/candidate/${image}`, bytes)
    put(`${dir}/v001/candidate/manifest.json`, { schemaVersion: 1, outfit: season, trials: [{
      board: 'uma', actorId: member.identity, patternBoard: 'uma', patternActorId: member.identity,
      current: { path: current }, patternRole: 'fit', pattern: { path: fit },
      candidate: { image, sha256: createHash('sha256').update(bytes).digest('hex') },
    }] })
  }
  const page = (season: string, board = 'uma') => renderGalleryPage(mounts,
    `/character-art/uma-farm/outfit-reviews/${season}`, new URLSearchParams({ board }))
  const [spring, summer, otherBoard] = await Promise.all([page('spring'), page('summer'), page('spring', 'gen')])
  expect(spring!.match(/id="actor-zoe-vale"/g)).toHaveLength(1)
  expect(spring).toContain('<h4>Spring</h4>')
  expect(spring).toContain('<h4>Summer</h4>')
  for (const season of ['spring', 'summer']) {
    expect(spring).toContain(`current-${season}.png`)
    expect(spring).toContain(`${season}-trial.png`)
  }
  expect(spring).toContain('Fit reference <a href="/_gallery/media/work/' + fit)
  expect(summer).toContain('summer-trial.png')
  expect(summer).not.toContain('spring-trial.png')
  expect(otherBoard).not.toContain('summer-trial.png')
})

it('shows a single seasonal image per character in the selected tier, in board and slot order', async () => {
  const { mounts, put } = fixture()
  const member = (identity: string, spot: number, tier = 'T1') => ({
    identity, key: identity, name: identity, tier, spot, folder: `characters/${identity}`, album: 'characters',
  })
  const first = member('first-trial', 1), second = member('second-approved', 2)
  const fallback = member('album-fallback', 1), unavailable = member('missing-look', 1)
  const later = member('later-tier', 1, 'T2')
  const laterBoard = member('later-other-board', 1, 'T2')
  put('work/farm-life/cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', franchiseBoards: [
    { id: 'zzz', label: 'ZZZ', members: [unavailable] },
    { id: 'gen', label: 'GEN', members: [fallback, laterBoard] },
    { id: 'uma', label: 'UMA', members: [later, second, first] },
  ] })
  const actorRoot = `work/farm-life/${fallback.folder}`
  put(`${actorRoot}/active-study.json`, { activeVersion: 'v001' })
  const seasons = ['spring', 'summer', 'fall', 'winter']
  put(`${actorRoot}/v001/manifest.json`, { fullBodyAssets: seasons.map(outfit => ({
    id: outfit, outfit, image: `${outfit}-album.png`, ownerApproved: true,
  })) })
  for (const season of seasons) {
    put(`${actorRoot}/v001/${season}-album.png`)
    const root = `work/farm-life/outfit-reviews/${season}`
    put(`${root}/active-review.json`, { schemaVersion: 1, boardVersions: { uma: 'v001', gen: 'v001', zzz: 'v001' } })
    const trials = [first, second, later, laterBoard, unavailable].map(entry => {
      const image = `${season}-${entry.identity}.png`, bytes = `invented ${image}`
      put(`${root}/v001/candidate/${image}`, entry === unavailable ? 'changed fixture' : bytes)
      return {
        board: entry === unavailable ? 'zzz' : entry === laterBoard ? 'gen' : 'uma', actorId: entry.identity,
        variantStatus: entry === second ? 'approved' : 'trial',
        candidate: { image, sha256: createHash('sha256').update(bytes).digest('hex') },
      }
    })
    put(`${root}/v001/candidate/manifest.json`, { schemaVersion: 1, outfit: season, trials })
  }
  const root = '/character-art/uma-farm/outfit-reviews/tier-1/'
  for (const season of seasons) {
    const page = (await renderGalleryPage(mounts, root + season, blank))!
    const card = (id: string) => page.split(`id="actor-${id}"`)[1]?.split('</figure>')[0]
    const positions = ['uma-first-trial', 'uma-second-approved', 'gen-album-fallback', 'zzz-missing-look']
      .map(id => page.indexOf(`id="actor-${id}"`))
    expect(positions.every(n => n > -1)).toBe(true)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    expect(page.match(/<img\b/g)).toHaveLength(3)
    expect(card('uma-first-trial')).toContain(`${season}-first-trial.png`)
    expect(card('uma-first-trial')).toContain('>Latest review</span>')
    expect(card('uma-second-approved')).toContain('>Approved</span>')
    expect(card('gen-album-fallback')).toContain(`${season}-album.png`)
    expect(card('gen-album-fallback')).toContain('>Approved</span>')
    expect(card('zzz-missing-look')).toContain('Outfit unavailable')
    expect(page).not.toMatch(/later-tier|missing-look\.png/)
    const other = seasons.find(item => item !== season)!
    expect(card('uma-first-trial')).toContain(`${root}${other}#actor-uma-first-trial`)
    expect(page).not.toContain(`${other}-first-trial.png`)
  }
  const tier2 = (await renderGalleryPage(mounts, root.replace('tier-1/', 'tier-2/') + 'spring', blank))!
  expect(tier2).toContain('Spring · Tier 2')
  expect(tier2.match(/<img\b/g)).toHaveLength(2)
  expect(tier2.indexOf('id="actor-uma-later-tier"')).toBeLessThan(tier2.indexOf('id="actor-gen-later-other-board"'))
  expect(tier2).toContain('/outfit-reviews/tier-2/summer#actor-gen-later-other-board')
  expect(tier2).not.toContain('id="actor-uma-first-trial"')
})

it('scopes Combat Sprites by enemy album and unit ID', () => {
  const { mounts, put } = fixture()
  const roles = [
    ['bosses', 'guest-cast', 'unit-one'],
    ['boss-allies', 'guest-cast/casual', 'unit-one'],
    ['lieutenants', 'guest-cast/lieutenants', 'unit-two'],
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
      expect(page.match(/<nav class="tabs"[\s\S]*?<\/nav>/)?.[0].match(/<a /g)).toHaveLength(5)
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
  for (const category of ['pajama-outfits', 'wedding-anniversary-outfits', 'pajama-splash', 'wedding-anniversary-splash']) {
    const page = galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams('view=' + category))
    expect(page).not.toMatch(/one\.png|two\.png|anniversary\.png/)
    expect(page).not.toContain('aria-current="page">' + category)
    expect(galleryPage(mounts, '/gallery/farm-life/' + category, blank)).toBeNull()
  }
  expect(galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams('view=splash'))).not.toContain('anniversary.png')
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

it('uses one album route for outfits, approved facial expression crops, and splash art', () => {
  const { mounts, put } = fixture()
  const path = '/gallery/farm-life/characters/zoe-vale'
  put('work/farm-life/approved/look.png')
  put('work/farm-life/approved/manifest.json', { assets: [{ character: 'Zoe & Vale', outfit: 'spring', image: 'look.png', approval: { status: 'approved' } }] })
  put('work/farm-life/dialogue-portraits/base.png')
  put('work/farm-life/dialogue-portraits/face.png')
  put('work/farm-life/dialogue-portraits/manifest.json', { assets: [{ character: 'zoe-vale', outfit: 'spring', base: 'base.png', position: { x: 2, y: 3 }, outputs: [{ expression: 'happy', face: 'face.png' }] }] })
  put('work/farm-life/splash-art/manifest.json', { assets: [{ scene: 'first-meeting', character: 'Zoe & Vale', image: 'local.png', sha256: 'same-bytes' }] })
  put('work/farm-life/splash-art/local.png')
  put('art/universes/farm-life/index.json', { looks: [
    { kind: 'splash', id: 'duplicate', character: 'Zoe & Vale', path: 'images/copy.png', sha256: 'same-bytes' },
    { kind: 'splash', id: 'scene', character: 'Zoe & Vale', path: 'images/scene.png' },
  ] })
  put('art/universes/farm-life/images/copy.png')
  put('art/universes/farm-life/images/scene.png')
  const album = galleryPage(mounts, path, blank)!
  expect(album).toContain('Base Art')
  expect(album).toContain('Expressions')
  expect(album).toContain('Splash Art')
  expect(album).toContain('approved/look.png')
  expect(album).toContain('Original full-body reference')
  const portraits = galleryPage(mounts, path, new URLSearchParams('view=expressions'))!
  expect(portraits).toContain('No approved face emotes yet.')
  expect(portraits).not.toContain('dialogue-portraits/face.png')
  const splash = galleryPage(mounts, path, new URLSearchParams('view=splash'))!
  expect(splash).toContain('images/scene.png')
  expect(splash).toContain('splash-art/local.png')
  expect(splash).not.toContain('images/copy.png')
  expect(splash).not.toContain('approved/look.png')
})

it('prefers approved boss portrait sets and resolves the face for the selected outfit', () => {
  const { mounts, put } = fixture()
  const boss = 'work/cyberpunk/guest-cast/cast/tier-1/01-captain/unit'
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

it('shows the whole portrait only for the matching published outfit and neutral pin', () => {
  const { mounts, put } = fixture()
  const universe = universes.find(({ slug }) => slug === 'cyberpunk')!
  put('work/cyberpunk/cast/roster.json', { characters: [
    { name: 'Test Rider', tier: 'T1', record: '../characters/test-rider/character.json' },
  ] })
  put('work/cyberpunk/characters/test-rider/character.json', { id: 'test-rider', name: 'Test Rider' })
  const root = 'art/universes/cyberpunk/portraits'
  const base = { id: 'rider-street', character: 'test-rider', outfit: 'street', path: 'bases/street.png', sha256: 'neutral-pin' }
  const portrait = { id: 'rider-relieved', character: 'test-rider', outfit: 'street', expression: 'relieved', path: 'portraits/relieved.png', sha256: 'finished-pin' }
  const state = { character: 'test-rider', outfit: 'street', expression: 'relieved', base: base.id, portrait: portrait.id, approvedSha256: portrait.sha256 }
  put(`${root}/bases/street.png`)
  put(`${root}/portraits/relieved.png`)
  put(`${root}/index.json`, { bases: [base], portraits: [portrait], states: [
    { ...state, baseSha256: base.sha256 },
    { ...state, expression: 'defiant', baseSha256: 'different-neutral' },
  ] })
  const [entry] = entries(mounts, universe, 'characters')
  const [set] = library(mounts, universe, 'characters').portraits(entry!)
  expect(set?.states.map(({ label }) => label)).toEqual(['Neutral', 'Relieved'])
  expect(set?.states[1]).toEqual({ label: 'Relieved', image: expect.stringContaining('/portraits/relieved.png') })
})

it('keeps same-name boss and lieutenant dialogue portraits on their respective unit albums', () => {
  const { mounts, put } = fixture()
  const universe = universes[2]
  const cast = 'work/cyberpunk/guest-cast'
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
  for (const [dir, id] of [['guest-cast', 'unit-one'], ['guest-cast/casual', 'unit-one'], ['guest-cast/lieutenants', 'unit-two']]) {
    put(`work/cyberpunk/${dir}/cast/tier-1/01-captain/common-name/character.json`, { id, name: 'Common Name', uma: { name: 'Captain' } })
  }
  const approval = { status: 'approved', by: 'owner' }
  const pilot = { unitId: 'unit-one', look: 'combat-station', image: 'local-pilot.png', approval, sha256: 'same-pilot' }
  put('work/cyberpunk/guest-cast/approved/manifest.json', { assets: [pilot, { unitId: 'unit-one', character: 'Common Name', look: 'armor', image: 'boss.png', approval }] })
  put('work/cyberpunk/guest-cast/approved/boss.png')
  put('work/cyberpunk/guest-cast/approved/local-pilot.png')
  put('work/cyberpunk/guest-cast/casual/approved/local-pilot.png')
  put('work/cyberpunk/guest-cast/casual/approved/manifest.json', { assets: [pilot, { unitId: 'unit-one', look: 'everyday', image: 'ally.png', approval }] })
  put('work/cyberpunk/guest-cast/casual/approved/ally.png')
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
  expect(bossAlbumRedirect('/gallery/cyberpunk/boss-allies/unit-one')).toBe('/character-art/uma-cyberpunk/human/unit-one')
  expect(bossAlbumRedirect('/cyberpunk/enemies/casual/approved/review.html')).toBe('/character-art/uma-cyberpunk/human')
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
  const root = 'work/cyberpunk/guest-cast'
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
  const root = 'work/cyberpunk/guest-cast'
  put(root + '/cast/tier-1/01-captain/unit/character.json', { id: 'unit-one', name: 'Unit One' })
  put(root + '/approved/manifest.json', { assets: [{
    unitId: 'unit-one', look: 'armor', image: 'pending-read.png', approval: { status: 'approved', by: 'owner' },
  }] })
  put('enemy/cyberpunk/index.json', { looks: [{ unitId: 'unit-one', look: 'armor', path: 'published.png' }] })
  const page = galleryPage(mounts, '/gallery/cyberpunk/bosses/unit-one', blank)!
  expect(page).toContain('src="/_gallery/media/work/cyberpunk/guest-cast/approved/pending-read.png"')
  expect(page).toContain('data-cover-alternatives="[{&quot;url&quot;:&quot;/_gallery/media/enemy/cyberpunk/published.png')
  expect(page.match(/<figure class="work">/g)).toHaveLength(1)
})

it.each([
  ['characters', 'characters/example-unit', 'approved'],
  ['bosses', 'guest-cast/cast/tier-1/01-captain/example-unit', 'guest-cast/approved'],
  ['aasimar', 'guest-cast/lieutenants/cast/tier-1/01-captain/example-unit', 'guest-cast/lieutenants/approved'],
])('leads a Cyberpunk %s album with the numbered approved Base Art', (role, folder, collection) => {
  const { mounts, put } = fixture()
  const root = 'work/cyberpunk'
  const actor = 'example-unit'
  const sha256 = 'a'.repeat(64)
  const approval = { status: 'approved', by: 'owner', sha256 }
  put(root + '/farm-spring-start.json', { kind: 'farm-spring-reference-roster', schemaVersion: 1 })
  put(root + '/cast/ranker-albums.json', {
    schemaVersion: 1, kind: 'ranker-albums', revision: 1,
    franchiseBoards: [{ id: 'gen', label: 'GEN', members: [{
      identity: actor, key: actor, name: 'Example Unit', tier: 'T1', spot: 1, folder, album: role,
    }] }],
  })
  put(root + '/' + folder + '/character.json', {
    id: actor, references: [{ kind: 'art', file: 'original.png' }],
    farmSpringReference: { actorId: actor, source: 'uma-farm', storage: 'farm-roster', usage: 'reference-only',
      file: 'approved/source-spring.png', width: 1, height: 1, sha256 },
  })
  put(root + '/' + folder + '/original.png')
  put(root + '/' + folder + '/active-study.json', { activeVersion: 'v001' })
  put(root + '/' + folder + '/v001/manifest.json', {
    fullBodyAssets: [{ outfit: 'outdoors', image: 'earlier-study.png', ownerApproved: true }],
  })
  put(root + '/' + folder + '/v001/earlier-study.png')
  put('work/farm-life/approved/source-spring.png')
  const approved = root + '/' + collection
  const info = { unitId: actor, character: 'Example Unit', kind: 'casual', sha256, approval }
  const assets = [
    { ...info, id: 'older', look: 'pilot', image: 'older.png' },
    { ...info, id: 'second', look: 'biker', image: 'second.png', baseArtNumber: 2 },
    { ...info, id: 'first', look: 'outdoors', image: 'first.png', baseArtNumber: 1 },
  ]
  put(approved + '/manifest.json', { assets })
  for (const file of ['older.png', 'first.png', 'second.png']) put(approved + '/' + file)
  const route = '/character-art/uma-cyberpunk/gen/' + actor
  const page = galleryPage(mounts, route, blank)!
  expect(page).toContain('<strong>Spring</strong>')
  expect(page).toContain('<strong>Biker</strong>')
  const bikerOnly = page.match(/<section class="album-group"><h2>Date Outfits<\/h2>(.*?)<\/section>/s)?.[1]
  expect(bikerOnly).toContain('<strong>Biker</strong>')
  expect(bikerOnly).not.toContain('Swimsuit')
  expect(page.indexOf('first.png')).toBeLessThan(page.indexOf('second.png'))
  expect(page.indexOf('second.png')).toBeLessThan(page.indexOf('older.png'))
  expect(page.indexOf('first.png')).toBeLessThan(page.indexOf('source-spring.png'))
  expect(page).toContain('Original references')
  expect(page).not.toContain('<h2>Combat</h2>')
  expect(page).not.toContain('earlier-study.png')
  expect(galleryPage(mounts, route + '/splash-art', blank)).not.toContain('<strong>Spring</strong>')

  const moreLooks = ['pilot-suit', 'pajama', 'body-armor', 'helmeted-armor'].map((look, index) => ({
    ...info, id: look, look, image: look + '.png', baseArtNumber: index + 3,
  }))
  for (const look of moreLooks) put(approved + '/' + look.image)
  const helmet = moreLooks[3]!
  const firstFive = [...assets, ...moreLooks.slice(0, 3)]
  put(approved + '/manifest.json', { assets: [...firstFive.filter(look => look.look !== 'body-armor'), { ...helmet, baseArtNumber: 5 }] })
  expect(galleryPage(mounts, route, blank)).toContain('source-spring.png')
  put(approved + '/manifest.json', { assets: firstFive.map(look => look.look === 'body-armor'
    ? { ...look, approval: { ...approval, sha256: 'b'.repeat(64) } } : look) })
  expect(galleryPage(mounts, route, blank)).toContain('source-spring.png')
  put(approved + '/manifest.json', { assets: firstFive })
  const complete = galleryPage(mounts, route, blank)!
  expect(complete).toContain('<strong>Body Armor</strong>')
  expect(complete).toContain('Original references')
  expect(complete).not.toContain('source-spring.png')
  expect(complete).not.toContain('<h2>Base reference</h2>')
  expect(complete).toContain('<h2>Seasonal Outfits</h2>')
  expect(complete).toContain('<h2>Combat</h2>')

  const seasonal = ['summer-outdoors', 'fall-outdoors', 'winter-outdoors'].map((look, index) => ({
    ...info, id: look, look, image: look + '.png', baseArtNumber: index + 7,
  }))
  for (const look of seasonal) put(approved + '/' + look.image)
  const olderCombat = { ...info, id: 'older-combat', look: 'older-combat', kind: 'combat', image: 'older-combat.png' }
  if (role === 'bosses') put(approved + '/' + olderCombat.image)
  const swimsuit = { ...info, id: 'swimsuit', look: 'swimsuit', image: 'swimsuit.png', baseArtNumber: 10 }
  const mechanic = { ...info, id: 'mechanic-work', look: 'mechanic-work', image: 'mechanic-work.png', baseArtNumber: 11 }
  const awakened = { ...info, id: 'armored-awakened', look: 'armored-awakened', image: 'armored-awakened.png', baseArtNumber: 12 }
  put(approved + '/' + swimsuit.image)
  put(approved + '/' + mechanic.image)
  put(approved + '/' + awakened.image)
  put(approved + '/manifest.json', { assets: [awakened, mechanic, swimsuit, ...seasonal, ...firstFive, helmet, ...(role === 'bosses' ? [olderCombat] : [])] })
  const seasonalPage = galleryPage(mounts, route, blank)!
  expect([...seasonalPage.matchAll(/<section class="album-group"><h2>([^<]+)<\/h2>/g)].map(([, heading]) => heading))
    .toEqual(['Seasonal Outfits', 'Date Outfits', 'Combat', 'Other Base Art'])
  expect(seasonalPage).toContain('<strong>Summer</strong>')
  expect(seasonalPage).toContain('<strong>Fall</strong>')
  expect(seasonalPage).toContain('<strong>Winter</strong>')
  const dates = seasonalPage.match(/<section class="album-group"><h2>Date Outfits<\/h2>(.*?)<\/section>/s)?.[1]
  expect([...dates!.matchAll(/<strong>(.*?)<\/strong>/g)].map(([, label]) => label)).toEqual([
    'Pajamas', 'Swimsuit', 'Mechanic Work', 'Biker',
  ])
  expect(seasonalPage.match(/<strong>Biker<\/strong>/g)).toHaveLength(1)
  expect(seasonalPage.match(/<strong>Pajamas<\/strong>/g)).toHaveLength(1)
  expect(seasonalPage.match(/<strong>Swimsuit<\/strong>/g)).toHaveLength(1)
  expect(seasonalPage.match(/<strong>Mechanic Work<\/strong>/g)).toHaveLength(1)
  expect(seasonalPage.match(/<h2>Combat<\/h2>/g)).toHaveLength(1)
  const combat = seasonalPage.match(/<section class="album-group"><h2>Combat<\/h2>(.*?)<\/section>/s)?.[1]
  expect([...combat!.matchAll(/<strong>(.*?)<\/strong>/g)].slice(0, 2).map(([, label]) => label))
    .toEqual(['Body Armor', 'Armored Awakened'])
  expect(seasonalPage).not.toContain(helmet.image)
  expect(combat).not.toContain('Pilot Suit')
  if (role === 'bosses') expect(combat).toContain(olderCombat.image)
  const sorted = ['first.png', ...seasonal.map(look => look.image), 'second.png', 'body-armor.png', awakened.image]
  const starts = sorted.map(file => seasonalPage.indexOf(file))
  expect(starts[0]).toBeGreaterThanOrEqual(0)
  expect(starts.every((start, index) => index === 0 || start > starts[index - 1]!)).toBe(true)
  expect(seasonalPage).not.toContain('source-spring.png')
})

it('opens a Cyberpunk DLC Date Outfit album from its direct URL', () => {
  const { mounts, put } = fixture()
  const root = 'work/cyberpunk'
  const actor = 'example-extra'
  const route = '/character-art/uma-cyberpunk/gen'
  const sha256 = 'a'.repeat(64)
  const approval = { status: 'approved', by: 'owner', sha256 }
  put(root + '/cast/ranker-albums.json', {
    kind: 'ranker-albums', schemaVersion: 1, franchiseRevision: 1,
    franchiseBoards: [{ id: 'gen', label: 'GEN', tierLabels: { T7: 'DLC 3' }, members: [{
      identity: actor, key: actor, name: 'Example Extra', tier: 'T7', spot: 1, folder: 'franchise-cast/' + actor, album: 'franchise',
    }] }],
  })
  put(root + '/approved/manifest.json', { assets: [
    { id: 'swimsuit', characterKey: actor, outfit: 'swimsuit', image: 'swimsuit.png', baseArtNumber: 10, sha256, approval },
    { id: 'biker', characterKey: actor, outfit: 'biker', image: 'biker.png', sha256, approval },
  ] })
  put(root + '/approved/swimsuit.png')
  put(root + '/approved/biker.png')
  expect(galleryPage(mounts, route, blank)).not.toContain('Example Extra')
  const album = galleryPage(mounts, route + '/' + actor, blank)
  const dateOutfit = album?.match(/<section class="album-group"><h2>Date Outfits<\/h2>(.*?)<\/section>/s)?.[1]
  expect(dateOutfit).toContain('<strong>Swimsuit</strong>')
  expect(dateOutfit).toContain('<strong>Biker</strong>')
  expect(dateOutfit!.indexOf('swimsuit.png')).toBeLessThan(dateOutfit!.indexOf('biker.png'))
})

it('refreshes the indexed boss roster and falls back to cast files for an invalid index', () => {
  const { mounts, put } = fixture()
  const path = 'work/cyberpunk/guest-cast/cast'
  const record = path + '/tier-1/01-captain/unit/character.json'
  const cast = join(mounts.work, 'cyberpunk', 'guest-cast', 'cast')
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
  const farm = universes.find(universe => universe.slug === 'farm-life')!
  const actor = entries(mounts, farm, 'characters').find(entry => entry.key === 'arden-d-or')!
  expect(library(mounts, farm, 'characters').portraits(actor)).toMatchObject([{
    base: '/_gallery/media/art/universes/farm-life/portraits/bases/spring.png',
    states: [{ label: 'Neutral' }, { label: 'Happy', face: '/_gallery/media/art/universes/farm-life/portraits/faces/happy.png' }],
  }])
})


it('combines the boss splash catalogs while preserving shared and lieutenant scenes', () => {
  const { mounts, put } = fixture()
  for (const dir of ['guest-cast', 'guest-cast/casual', 'guest-cast/lieutenants']) {
    put(`work/cyberpunk/${dir}/cast/tier-1/01-captain/member/character.json`, { id: 'unit-one', name: 'Member' })
  }
  const scenes = ['seated-neutral', 'seated-relieved', 'seated-remorseful', 'standing-neutral']
  put('work/cyberpunk/guest-cast/casual/splash-art/manifest.json', { assets: scenes.map((scene) => ({
    id: scene, scene, unitId: 'unit-one', image: `${scene}.png`, approval: { status: 'approved' },
  })) })
  for (const scene of scenes) put(`work/cyberpunk/guest-cast/casual/splash-art/${scene}.png`)
  put('work/cyberpunk/guest-cast/splash-art/manifest.json', { assets: [{ scene: 'battle', unitId: 'unit-one', image: 'battle.png' }] })
  put('work/cyberpunk/guest-cast/splash-art/battle.png')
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
  const retired = { character: 'Zoe & Vale', scene: 'retired', sha256: 'retired-bytes', albumRemoval: { status: 'removed-from-album' } }
  const previousAssets = [retired, { character: 'Zoe & Vale', sha256: 'history-only' }]
  put(manifest, { assets: [], previousAssets })
  put('art/universes/farm-life/index.json', { looks: [
    { kind: 'splash', id: 'retired-copy', character: 'Zoe & Vale', path: 'images/retired.png', sha256: 'retired-bytes' },
    { kind: 'splash', id: 'other-scene', character: 'Zoe & Vale', path: 'images/other.png', sha256: 'other-bytes' },
    { kind: 'splash', id: 'history-scene', character: 'Zoe & Vale', path: 'images/history.png', sha256: 'history-only' },
    { kind: 'splash', id: 'other-character', character: 'Amber Reed', path: 'images/amber.png', sha256: 'retired-bytes' },
    { outfit: 'spring', character: 'Zoe & Vale', path: 'images/outfit.png', sha256: 'retired-bytes' },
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
  put(manifest, { assets: [{ character: 'Zoe & Vale', scene: 'restored', image: 'restored.png', sha256: 'retired-bytes', approval: { status: 'approved' } }], previousAssets })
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



it('shows splash short IDs in recorded scene order without merging expression variants', () => {
  const { mounts, put } = fixture()
  const root = 'work/farm-life/splash-art'
  const scenes = [
    { id: 'warm-room', scene: 'room-tender', title: 'Room', expression: 'tender', shortId: 'S04', order: 4, image: 'tender.png' },
    { id: 'arrival', scene: 'arrival', title: 'Meeting', shortId: 'S01', order: 1, image: 'meeting.png' },
    { id: 'plain-room', scene: 'room-neutral', title: 'Room', expression: 'neutral', shortId: 'S03', order: 3, image: 'neutral.png' },
    { id: 'station', scene: 'station', title: 'Station', shortId: 'S02', order: 2, image: 'station.png' },
    { id: 'legacy', scene: 'legacy', title: 'Older scene', image: 'legacy.png' },
  ]
  put(root + '/manifest.json', { assets: scenes.map(scene => ({ ...scene, character: 'Zoe & Vale', approval: { status: 'approved' } })) })
  for (const scene of scenes) put(root + '/' + scene.image)
  const entry = entries(mounts, universes[1], 'characters')[0]!
  const files = library(mounts, universes[1], 'characters').files(entry, true)
  expect(files.map(file => file.label)).toEqual(['S01 · Meeting', 'S02 · Station', 'S03 · Room', 'S04 · Room', 'Older scene'])
  expect(files.map(file => file.url.split('/').at(-1))).toEqual(['meeting.png', 'station.png', 'neutral.png', 'tender.png', 'legacy.png'])
  const page = galleryPage(mounts, '/gallery/farm-life/characters/zoe-vale', new URLSearchParams('view=splash'))!
  expect(page.indexOf('S01 · Meeting')).toBeLessThan(page.indexOf('S04 · Room'))
  expect(page.match(/<figure class="work"/g)).toHaveLength(5)
})
