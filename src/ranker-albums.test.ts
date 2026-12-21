import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { test, expect } from 'vitest'
import { prepareRankerAlbums, rankerAlbumSlots } from './ranker-albums.js'
import { digest } from './private-art.js'
import { galleryPage } from './gallery-pages.js'
import { albumIndexFile, legacyRoleTiers, type RankerAlbumIndex } from './ranker-album-data.js'

function examplePlan() {
  const ids = ['uma', 'human', 'elf', 'tiefling', 'aasimar', 'enemies']
  return { rankerCanon: { schemaVersion: 1, revision: 1, publishedAt: '2026-01-01T00:00:00Z', lanes: ids.map((id, i) => ({
    id, shortlist: [], notUsing: [], tiers: id === 'enemies' ? [] : ([...legacyRoleTiers] as string[]).reverse().map((tier, j) => ({
      tier, slots: Array.from({ length: 10 }, (_, k) => {
        const spot = 10 - k, identity = ['fixture', id, j, k].join('-')
        return { spot, pick: { id: identity, identity, name: 'Fixture ' + spot, franchise: i === 0 ? 'uma' : 'example', characterId: 900 + j * 10 + k, outfitId: 9900 + j * 10 + k } }
      }),
    })),
  })) } }
}

function fourTierPlan() {
  const { rankerCanon } = examplePlan()
  const rankBands = legacyRoleTiers.slice(0, 4).map(id => ({ id, label: 'Tier ' + id.slice(1), kind: 'tier' }))
  return { rankerCanon: { ...rankerCanon, rankBands: [...rankBands, ...[5, 6, 7, 8].map(number => ({
    id: 'T' + number, label: 'DLC ' + (number - 4), kind: 'dlc',
  }))], lanes: rankerCanon.lanes.map(lane => ({ ...lane, tiers: lane.tiers.map(tier => ({ ...tier,
    slots: tier.slots.map(slot => lane.id === 'uma' && tier.tier === 'T4' && slot.spot === 5 ? { ...slot, pick: null } : slot),
  })) })) } }
}

test('joins each of the five album picks by exact tier and spot, regardless of input order', () => {
  const plan = examplePlan()
  const result = rankerAlbumSlots(plan)
  expect(result.slots).toHaveLength(50)
  expect(result.slots[0]).toMatchObject({ tier: 'T1', spot: 1 })
  expect(result.slots[0]?.picks.tieflings?.identity).toBe('fixture-tiefling-4-9')
  plan.rankerCanon.lanes[2]!.tiers[0]!.slots.pop()
  expect(() => rankerAlbumSlots(plan)).toThrow('aligned')
})

test('uses canonical four-tier bands and leaves open role-lane spots unpaired', () => {
  const result = rankerAlbumSlots(fourTierPlan())
  expect(result.officialTiers).toEqual(['T1', 'T2', 'T3', 'T4'])
  expect(result.slots).toHaveLength(40)
  const openUma = result.slots.find(slot => slot.tier === 'T4' && slot.spot === 5)!
  expect(openUma.picks.characters).toBeUndefined()
  expect(openUma.picks.bosses?.identity).toBe('fixture-human-1-5')
  expect(result.extraUmas).toHaveLength(10)
  expect(result.extraUmas.every(slot => slot.tier === 'T5')).toBe(true)
  expect(result.tierLabels).toMatchObject({ T4: 'Tier 4', T5: 'DLC 1', T8: 'DLC 4' })
})

test('shows split albums, old direct links, and a closed Unranked section', () => {
  const work = mkdtempSync(join(tmpdir(), 'ranker-album-'))
  const root = join(work, 'cyberpunk', 'cast')
  mkdirSync(root, { recursive: true })
  const fighter = { identity: 'fixture-elf', key: 'fixture-elf', name: 'Fixture Elf', tier: 'T2',
    folder: 'guest-cast/lieutenants/cast/tier-1/01-fixture/fixture-elf' }
  const retired = { identity: 'fixture-retired', key: 'fixture-retired', name: 'Fixture Retired', tier: 'Unranked', folder: 'characters/fixture-retired' }
  const index: RankerAlbumIndex = { schemaVersion: 1, kind: 'ranker-albums', revision: 1, publishedAt: '2026-01-01',
    albums: { characters: [retired], bosses: [], elves: [fighter], tieflings: [], aasimar: [], lieutenants: [fighter] } }
  writeFileSync(join(root, albumIndexFile), JSON.stringify(index))
  const page = (path: string) => galleryPage({ work, art: '', enemy: '' }, '/gallery/cyberpunk' + path, new URLSearchParams())
  expect(page('')).toContain('/character-art/uma-cyberpunk/devil')
  expect(page('/elves')).toContain('Lieutenant (Tanks)')
  expect(page('/lieutenants/fixture-elf')).toContain('Fixture Elf')
  expect(page('/characters')).toContain('<details class="tier unranked" data-tier><summary>Unranked (1)</summary>')
  const quest = join(work, 'high-fantasy', 'cast')
  mkdirSync(quest, { recursive: true })
  writeFileSync(join(quest, albumIndexFile), JSON.stringify(index).replaceAll('guest-cast/', 'enemies/'))
  const questPage = (path: string) => galleryPage({ work, art: '', enemy: '' }, '/gallery/high-fantasy' + path, new URLSearchParams())
  expect(questPage('/lieutenants')).toContain('<h1>Lieutenants</h1>')
  expect(questPage('/lieutenants/fixture-elf')).toContain('/character-art/uma-quest/lieutenants">Lieutenants</a>')
  expect(questPage('/elves')).toContain('<h1>Elf</h1>')
})

test('refreshes Quest originals from a pinned release without reading another world or changing its rank', () => {
  const work = mkdtempSync(join(tmpdir(), 'ranker-original-'))
  try {
    const root = join(work, 'high-fantasy'), master = join(work, 'master'), ranker = join(work, 'ranker')
    const home = 'characters/fixture-rider', member = { identity: 'fixture-rider', key: 'fixture-rider', name: 'Fixture Rider',
      folder: home, tier: 'T2', spot: 6 }
    const put = (file: string, data: unknown) => {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, Buffer.isBuffer(data) ? data : JSON.stringify(data))
    }
    const record = join(root, home, 'character.json'), study = join(root, home, 'v001/manifest.json')
    const index = { schemaVersion: 1, kind: 'ranker-albums', revision: 1, publishedAt: '2026-01-01', albums: { characters: [member] } }
    put(join(root, 'cast', albumIndexFile), index)
    put(record, { id: member.identity, name: member.name, outfitId: 9900, authoringBase: { universe: 'cyberpunk' }, references: [
      { kind: 'art', sourceUniverse: 'cyberpunk', file: '../../../cyberpunk/characters/fixture-rider/references/pilot.png' },
      { kind: 'legacy-art', file: 'references/original.webp' },
    ] })
    put(join(root, home, 'references/original.webp'), Buffer.from('fixture original art'))
    put(study, { marker: 'retained approval bytes' })
    const face = Buffer.from('fixture original profile'), sha256 = digest(face)
    const faceFile = 'art/outfit-faces/9900.' + sha256.slice(0, 16) + '.webp'
    put(join(master, 'manifest.json'), { art: { images: { 'outfit-faces': { '9900': { path: faceFile } } } },
      files: [{ path: faceFile, sha256 }] })
    put(join(master, faceFile), face)
    const options = { work, plan: examplePlan(), master: [master], ranker, universe: 'high-fantasy' as const, referencesOnly: true }
    expect(prepareRankerAlbums({ ...options, dryRun: true }).changedFiles).toBeGreaterThan(0)
    expect(readFileSync(record, 'utf8')).toContain('cyberpunk')
    prepareRankerAlbums(options)
    const updated = readFileSync(record, 'utf8')
    expect(updated).not.toContain('cyberpunk')
    expect(updated).toContain('references/original.webp')
    expect(updated).toContain(sha256)
    expect(readFileSync(study, 'utf8')).toBe('{"marker":"retained approval bytes"}')
    expect(JSON.parse(readFileSync(join(root, 'cast', albumIndexFile), 'utf8')).albums.characters[0]).toMatchObject(member)
    expect(prepareRankerAlbums({ ...options, check: true }).changedFiles).toBe(0)
    const page = galleryPage({ work, art: '', enemy: '' }, '/character-art/uma-quest/uma/fixture-rider', new URLSearchParams())
    expect(page).toContain('Original full-body reference')
    expect(page).toContain('Original profile portrait')
    expect(page).not.toContain('/_gallery/media/work/cyberpunk/')
  } finally { rmSync(work, { recursive: true, force: true }) }
})

test('uses Ranker group names and keeps DLC spots separate from the main lineup', () => {
  const plan = examplePlan()
  const uma = plan.rankerCanon.lanes[0]!
  const mainPick = uma.tiers[0]!.slots[0]!.pick
  uma.tiers.push({ tier: 'T6', slots: [{ spot: 2,
    pick: { ...mainPick, identity: 'fixture-dlc', id: '99101', characterId: 991, outfitId: 99101 } }] })
  Object.assign(uma.tiers.at(-1)!, { label: 'DLC 1' })
  Object.assign(plan.rankerCanon.lanes[3]!, { label: 'Devil' })
  const result = rankerAlbumSlots(plan)
  expect(result.slots).toHaveLength(50)
  expect(result.extraUmas).toEqual([expect.objectContaining({ tier: 'T6', spot: 2 })])
  expect(result.labels.tieflings).toBe('Devil')
  expect(result.tierLabels.T6).toBe('DLC 1')
})



test('installs DLC 1 with verified references and keeps the direct operator album accessible', () => {
  const work = mkdtempSync(join(tmpdir(), 'ranker-dlc-'))
  try {
    const { rankerCanon } = examplePlan()
    const root = join(work, 'farm-life'), ranker = join(work, 'ranker')
    const put = (file: string, data: unknown) => {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, Buffer.isBuffer(data) ? data : JSON.stringify(data))
    }
    const identity = 'ak-endfield-fixture'
    const asset = (kind: string) => {
      const bytes = Buffer.from('example-' + kind)
      const filename = 'assets/enemies/' + identity + '-' + kind + '.' + digest(bytes).slice(0, 8) + '.webp'
      put(join(ranker, filename), bytes)
      return filename
    }
    const art = asset('art'), face = asset('face'), splash = asset('splash')
    put(join(ranker, 'imports/arknights.json'), { units: [{ id: identity, images: { art, face, splash } }] })
    const sample = { id: identity, identity, name: 'Fixture operator', franchise: 'arknights', art, face }
    const plan = { release: '000000000001', rankerCanon: { ...rankerCanon, franchiseRankings: ['uma', 'gen', 'hsr', 'wuwa', 'zzz'].map(id => ({
      id, label: id.toUpperCase(), tiers: id === 'gen' ? [{ tier: 'T6', label: 'DLC 1', slots: [{ spot: 2, pick: sample }] },
        { tier: 'T7', label: 'DLC 2', slots: [{ spot: 1, pick: { ...sample, id: 'fixture-later', identity: 'fixture-later' } }] }] : [],
    })) } }
    const roles = { characters: [], bosses: [], elves: [], tieflings: [], aasimar: [], lieutenants: [] }
    const indexFile = join(root, 'cast', albumIndexFile)
    put(indexFile, { schemaVersion: 1, kind: 'ranker-albums', revision: 1, albums: roles })
    const planFile = join(ranker, 'plan.json')
    put(planFile, plan)
    const options = { work, plan, master: [], ranker, universe: 'farm-life' as const, boardsOnly: true }
    prepareRankerAlbums(options)
    const installed = JSON.parse(readFileSync(indexFile, 'utf8')) as RankerAlbumIndex
    expect(installed.albums).toEqual(roles)
    expect(installed.franchiseBoards?.find(board => board.id === 'gen')?.members).toEqual([
      expect.objectContaining({ identity, tier: 'T6', spot: 2, franchiseReference: { art: splash, face, release: plan.release } }),
    ])
    const album = join(root, 'franchise-cast', identity)
    const record = JSON.parse(readFileSync(join(album, 'character.json'), 'utf8'))
    expect(record.references.find((ref: { kind: string }) => ref.kind === 'art').sha256).toBe(digest(Buffer.from('example-splash')))
    expect(prepareRankerAlbums({ ...options, check: true }).changedFiles).toBe(0)
    const mounts = { work, art: '', enemy: '', rankerPlan: planFile, rankerEnemies: join(ranker, 'assets/enemies') }
    const page = (tail: string) => galleryPage(mounts, '/character-art/uma-farm/gen' + tail, new URLSearchParams())
    expect(page('')).not.toContain('<h2>DLC 1</h2>')
    expect(page('')).not.toContain('<h2>DLC 2</h2>')
    expect(page('/' + identity)).toContain('Original full-body reference')
  } finally { rmSync(work, { recursive: true, force: true }) }
})

test.each(['cyberpunk', 'high-fantasy'] as const)('previews and installs DLC 3 and DLC 4 placements for %s', universe => {
  const work = mkdtempSync(join(tmpdir(), 'ranker-bands-'))
  try {
    const root = join(work, universe), ranker = join(work, 'ranker')
    const put = (file: string, data: unknown) => {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, Buffer.isBuffer(data) ? data : JSON.stringify(data))
    }
    const original = (kind: string) => {
      const bytes = Buffer.from('fixture-original-' + kind)
      const sha256 = digest(bytes)
      const file = `assets/enemies/fixture-${kind}.${sha256.slice(0, 8)}.webp`
      put(join(ranker, file), bytes)
      return { file, sha256 }
    }
    const art = original('art'), face = original('face')
    const picks = ['T7', 'T8'].map((tier, index) => {
      const identity = 'fixture-dlc-' + tier.toLowerCase()
      const pick = { id: identity, identity, name: 'Fixture DLC ' + (index + 3), franchise: 'example', art: art.file, face: face.file }
      return { tier, slots: [{ spot: index + 4, pick }] }
    })
    const { rankerCanon } = fourTierPlan()
    const plan = { release: '000000000001', rankerCanon: { ...rankerCanon, franchiseRankings: ['uma', 'gen', 'hsr', 'wuwa', 'zzz'].map(id => ({
      id, label: id.toUpperCase(), tiers: id === 'uma' ? picks : [],
    })) } }
    const roles = { characters: [], bosses: [], elves: [], tieflings: [], aasimar: [], lieutenants: [] }
    const indexFile = join(root, 'cast', albumIndexFile)
    put(indexFile, { schemaVersion: 1, kind: 'ranker-albums', revision: 1, albums: roles })
    const before = readFileSync(indexFile)
    const options = { work, plan, master: [], ranker, universe, boardsOnly: true }
    const preview = prepareRankerAlbums({ ...options, dryRun: true })
    expect(preview.universes[0]?.franchiseBoards?.[0]).toMatchObject({ board: 'UMA', casts: 2, addedPlacements: { T7: [4], T8: [5] } })
    expect(readFileSync(indexFile)).toEqual(before)
    const actor = join(root, 'franchise-cast', 'fixture-dlc-t8')
    expect(existsSync(actor)).toBe(false)
    prepareRankerAlbums(options)
    const installed = JSON.parse(readFileSync(indexFile, 'utf8')) as RankerAlbumIndex
    expect(installed.albums).toEqual(roles)
    expect(installed.franchiseBoards?.[0]).toMatchObject({ tierLabels: { T7: 'DLC 3', T8: 'DLC 4' }, members: [
      { identity: 'fixture-dlc-t7', tier: 'T7', spot: 4 }, { identity: 'fixture-dlc-t8', tier: 'T8', spot: 5 },
    ] })
    const record = JSON.parse(readFileSync(join(actor, 'character.json'), 'utf8'))
    expect(record.rankerReference.sha256).toEqual({ art: art.sha256, face: face.sha256 })
    expect(prepareRankerAlbums({ ...options, check: true }).changedFiles).toBe(0)
  } finally { rmSync(work, { recursive: true, force: true }) }
})
