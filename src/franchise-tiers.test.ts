import { expect, test } from 'vitest'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { franchiseTierPage, galleryPage } from './gallery-pages.js'

test('the art queue separates official tiers and DLC, with slot order and source art', () => {
  const pick = (id: string, name: string, franchise: string) => ({
    id, identity: id, name, franchise, art: 'assets/cast/game/art/' + id + '.webp',
    face: 'assets/cast/game/face/' + id + '.webp',
  })
  const mounts = { work: 'missing', art: 'missing', enemy: 'missing', rankerCast: 'missing' }
  const plan = {
    rankerCanon: { franchiseRankings: [{ id: 'gen', tiers: [
      { tier: 'T10', slots: [{ spot: 1, pick: pick('alpha', 'Guest Alpha', 'sample-c') }] },
      { tier: 'T1', slots: [{ spot: 9, pick: pick('bravo', 'Guest Bravo', 'sample-a') },
        { spot: 6, pick: null }, { spot: 3, pick: pick('charlie', 'Guest Charlie', 'sample-b') }] },
    ] }] },
  }
  const official = franchiseTierPage(mounts, plan, 'gen')
  const dlc = franchiseTierPage(mounts, plan, 'gen', true)
  expect(official.indexOf('Guest Charlie')).toBeLessThan(official.indexOf('Guest Bravo'))
  expect(official).toContain('Spot 9 · sample-a')
  expect(official).toContain('/_gallery/media/rankerCast/game/art/bravo.webp')
  expect(official).not.toContain('Spot 6')
  expect(official).not.toContain('Guest Alpha')
  expect(dlc).toContain('DLC 5')
  expect(dlc).toContain('Spot 1 · sample-c')
  expect(dlc).not.toContain('Guest Bravo')
})

test('uses the installed Farm board labels, positions and legacy Uma URL', () => {
  const work = mkdtempSync(join(tmpdir(), 'farm-board-'))
  try {
    const put = (rel: string, value: unknown) => {
      const file = join(work, rel)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, JSON.stringify(value))
    }
    const actor = { identity: 'fixture-guest', key: 'fixture-guest', name: 'Fixture Guest',
      folder: 'franchise-cast/fixture-guest', tier: 'T1', spot: 1, album: 'franchise' }
    const uma = { identity: 'fixture-uma', key: 'fixture-uma', name: 'Fixture Uma',
      folder: 'characters/fixture-uma', tier: 'T2', spot: 4, album: 'characters' }
    put('farm-life/cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', revision: 45,
      tierLabels: { T1: 'Tier 1', T2: 'Tier 2' }, franchiseBoards: [
        { id: 'uma', label: 'UMA', members: [uma] }, { id: 'gen', label: 'GEN Test', members: [actor] },
      ], albums: { characters: [{ ...uma, tier: 'T1', spot: 1 }] } })
    const page = (path: string) => galleryPage({ work, art: '', enemy: '' }, path, new URLSearchParams())
    expect(page('/character-art/uma-farm')).toContain('<h2>GEN Test</h2>')
    expect(page('/gallery/farm-life/characters')).toContain('<h2>Tier 2</h2>')
    expect(page('/gallery/farm-life/characters')).toContain('Spot 4')
    expect(page('/character-art/uma-farm/gen')).toContain('/character-art/uma-farm/gen/fixture-guest')
    const member = page('/character-art/uma-farm/gen/fixture-guest')
    expect(member).toContain('/gen/fixture-guest/expressions')
    expect(member).not.toContain('/sprites')
    expect(page('/character-art/uma-farm/gen/fixture-guest/sprites')).toBeNull()
  } finally { rmSync(work, { recursive: true, force: true }) }
})


test.each([
  { folder: 'farm-life', world: 'uma-farm', outfit: 'spring', authoredProfile: true },
  { folder: 'cyberpunk', world: 'uma-cyberpunk', outfit: 'outdoors', authoredProfile: true },
  { folder: 'high-fantasy', world: 'uma-quest', outfit: 'adventurer', authoredProfile: false },
])('scopes visible tiers and approved album profiles for $world', ({ folder, world, outfit, authoredProfile }) => {
  const work = mkdtempSync(join(tmpdir(), 'profile-board-'))
  const put = (rel: string, value: unknown = 'synthetic image') => {
    const file = join(work, folder, rel)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(value))
  }
  const start = 'franchise-cast/fixture-starter'
  const members = [
    { identity: 'fixture-starter', key: 'fixture-starter', name: 'Fixture Starter', folder: start, tier: 'T1', album: 'franchise' },
    { identity: 'fixture-dlc', key: 'fixture-dlc', name: 'Fixture Reserve', folder: 'franchise-cast/fixture-dlc', tier: 'T5', album: 'franchise' },
  ]
  try {
    put('cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', revision: 2,
      franchiseBoards: [{ id: 'gen', label: 'GEN', tierLabels: { T1: 'Tier 1', T5: 'DLC 1' }, members }] })
    put(start + '/character.json', { id: 'fixture-starter', references: [{ kind: 'face', file: 'original.webp' }] })
    put(start + '/original.webp')
    put(start + '/active-study.json', { activeVersion: 'v001' })
    put(start + '/v001/base.png')
    const board = '/character-art/' + world + '/gen'
    const page = (url = board) => galleryPage({ work, art: '', enemy: '' }, url, new URLSearchParams())!
    const manifest = start + '/v001/manifest.json'
    put(manifest, { fullBodyAssets: [{ outfit, image: 'base.png' }] })
    const before = page()
    expect(before).toContain('<h2>Tier 1</h2>')
    if (authoredProfile) expect(before).toContain('original.webp')
    expect(before).not.toContain('base.png?profile=1')
    expect(before).not.toContain('<h2>DLC 1</h2>')
    expect(before).not.toContain('Fixture Reserve')
    expect(page('/character-art/' + world)).toContain('1 ranked')
    expect(page(board + '/fixture-dlc')).toContain('<h1>Fixture Reserve</h1>')
    put(manifest, { fullBodyAssets: [{ outfit, image: 'base.png', approval: { status: 'approved', by: 'owner' } }] })
    const after = page()
    expect(after.includes('base.png?profile=1')).toBe(authoredProfile)
  } finally { rmSync(work, { recursive: true, force: true }) }
})
