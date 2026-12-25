import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, expect, test } from 'vitest'
import { prepareRankerAlbums, rankerRelease } from './ranker-albums.js'
import { digest } from './private-art.js'
import { normalizeAlbumIndex, type RankerAlbumIndex } from './ranker-album-data.js'
import { franchiseBoardIds } from './franchise-tiers.js'

const boards = [...franchiseBoardIds]
const tiers = ['T1', 'T2', 'T3', 'T4']
/** Two spots a board in the first tier prove the filing; only the installed-roster checks need all 200. */
const spots = [2, 1]
const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })

type Pick = { id: string; identity: string; name: string; franchise: string; art?: string; face?: string; characterId?: number; outfitId?: number }
const fixturePick = (board: string, tier: string, spot: number): Pick => {
  const identity = [board, tier.toLowerCase(), spot].join('-')
  return { id: identity, identity, name: 'Fixture ' + identity, franchise: board === 'uma' ? 'uma' : 'example' }
}

function examplePlan(revision = 1) {
  return { release: '000000000001', rankerCanon: { schemaVersion: 1, revision, publishedAt: '2026-01-01T00:00:00Z',
    rankBands: [...tiers.map(id => ({ id, label: 'Tier ' + id.slice(1), kind: 'tier' })),
      ...[1, 2, 3, 4].map(number => ({ id: 'T' + (number + 4), label: 'DLC ' + number, kind: 'dlc' }))],
    franchiseRankings: boards.map(id => ({ id, label: id.toUpperCase(), tiers: [{
      tier: 'T1', slots: spots.map(spot => ({ spot, pick: fixturePick(id, 'T1', spot) })) }] })) } }
}

function fixture(universe: 'farm-life' | 'cyberpunk' | 'high-fantasy') {
  const work = mkdtempSync(join(tmpdir(), 'ranker-albums-'))
  roots.push(work)
  const root = join(work, universe), ranker = join(work, 'ranker'), indexFile = join(root, 'ranker/character-index.json')
  const put = (file: string, data: unknown) => {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, Buffer.isBuffer(data) ? data : JSON.stringify(data))
  }
  const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
  const original = (name: string) => {
    const bytes = Buffer.from('fixture original ' + name), sha256 = digest(bytes)
    const file = `assets/cast/${name}.${sha256.slice(0, 8)}.webp`
    put(join(ranker, file), bytes)
    return { file, sha256 }
  }
  put(indexFile, { schemaVersion: 1, kind: 'ranker-albums', actorLayout: 'stable-id', revision: 1, publishedAt: '2026-01-01', officialBoards: [], dlcBoards: [] })
  const run = (plan: unknown, options: { dryRun?: boolean; check?: boolean; referencesOnly?: boolean; master?: string[] } = {}) =>
    prepareRankerAlbums({ work, plan, master: [], ranker, universe, ...options })
  return { work, root, ranker, indexFile, put, read, original, run, index: () => normalizeAlbumIndex(read(indexFile)) as RankerAlbumIndex }
}

test('reads the revision and named bands, and refuses an export without official tiers', () => {
  const { bands, revision } = rankerRelease(examplePlan(7))
  expect(revision).toBe(7)
  expect(Object.fromEntries([...bands].map(([id, { label }]) => [id, label]))).toMatchObject({ T4: 'Tier 4', T5: 'DLC 1', T8: 'DLC 4' })
  const plan = examplePlan()
  plan.rankerCanon.rankBands = plan.rankerCanon.rankBands.filter(band => band.kind === 'dlc')
  expect(() => rankerRelease(plan)).toThrow('official tiers')
})

test.each(['farm-life', 'cyberpunk', 'high-fantasy'] as const)('files every board’s characters the same way in %s', universe => {
  const f = fixture(universe)
  expect(f.run(examplePlan(), { dryRun: true }).changedFiles).toBeGreaterThan(10)
  expect(existsSync(join(f.root, 'actors'))).toBe(false)
  f.run(examplePlan())
  const members = f.index().franchiseBoards!.flatMap(board => board.members.map(member => ({ ...member, board: board.id })))
  expect(members).toHaveLength(10)
  for (const member of members) {
    expect(member.folder).toBe('actors/' + member.identity)
    expect(member.album).toBe(member.board === 'uma' ? 'characters' : 'franchise')
  }
  const written = readFileSync(f.indexFile, 'utf8') + readFileSync(join(f.root, 'actors/gen-t1-1/character.json'), 'utf8') +
    readFileSync(join(f.root, 'ranker/official-checklist.md'), 'utf8')
  expect(written).not.toMatch(/boss|lieutenant|guest-cast|elves|tiefling|aasimar|\/enemies|species/i)
  expect(f.read(join(f.root, 'actors/gen-t1-1/character.json'))).toMatchObject({ kind: 'character', id: 'gen-t1-1',
    rankerPlacement: { scope: 'official', board: 'gen', band: 'T1', label: 'Tier 1', spot: 1, revision: 1 } })
  expect(f.run(examplePlan(), { check: true }).changedFiles).toBe(0)
})

test('keeps a character’s album, key and studies when they move, leave the boards and return', () => {
  const f = fixture('cyberpunk')
  f.run(examplePlan())
  const study = join(f.root, 'actors/gen-t1-1/v001/manifest.json')
  f.put(study, { marker: 'retained approval bytes' })
  const saved = f.read(f.indexFile)
  saved.officialBoards.find((board: { id: string }) => board.id === 'gen').members.find((member: { identity: string }) => member.identity === 'gen-t1-1').key = 'saved-key'
  f.put(f.indexFile, saved)
  const swap = (revision: number, first: Pick) => {
    const plan = examplePlan(revision)
    const slots = plan.rankerCanon.franchiseRankings[1]!.tiers[0]!.slots
    slots.find(slot => slot.spot === 1)!.pick = first
    return plan
  }
  f.run(swap(2, { ...fixturePick('gen', 'T1', 1), id: 'newcomer', identity: 'newcomer', name: 'Newcomer' }))
  expect(f.index().history).toEqual([expect.objectContaining({ identity: 'gen-t1-1', key: 'saved-key', tier: 'Unranked', folder: 'actors/gen-t1-1' })])
  expect(f.read(join(f.root, 'actors/gen-t1-1/character.json')).rankerPlacement).toEqual({ scope: 'history' })
  expect(f.read(join(f.root, 'actors/newcomer/character.json')).rankerPlacement).toMatchObject({ board: 'gen', spot: 1 })
  f.run(swap(3, fixturePick('gen', 'T1', 1)))
  expect(f.index().history).toEqual([expect.objectContaining({ identity: 'newcomer' })])
  expect(f.index().franchiseBoards![1]!.members.find(member => member.spot === 1 && member.tier === 'T1')).toMatchObject({ identity: 'gen-t1-1', key: 'saved-key' })
  expect(readFileSync(study, 'utf8')).toBe('{"marker":"retained approval bytes"}')
  expect(() => f.run(examplePlan(2))).toThrow('predates')
})

test('refuses one character on two boards', () => {
  const plan = examplePlan()
  plan.rankerCanon.franchiseRankings[1]!.tiers[0]!.slots[0]!.pick = fixturePick('uma', 'T1', 1)
  expect(() => fixture('farm-life').run(plan)).toThrow('more than one')
})

test('needs verified originals for a DLC newcomer', () => {
  const f = fixture('farm-life'), identity = 'ak-endfield-fixture'
  const splash = f.original('operator-splash'), face = f.original('operator-face')
  const plan = examplePlan()
  const newcomer = { id: identity, identity, name: 'Fixture operator', franchise: 'arknights', art: 'assets/cast/absent.00000000.webp', face: face.file }
  plan.rankerCanon.franchiseRankings[1]!.tiers.push({ tier: 'T6', slots: [{ spot: 2, pick: newcomer }] })
  expect(() => f.run(plan)).toThrow('Both original Ranker references are required for GEN DLC 2 spot 2.')
  f.put(join(f.ranker, 'imports/arknights.json'), { units: [{ id: identity, images: { splash: splash.file } }] })
  f.run(plan)
  const card = f.read(join(f.root, 'actors', identity, 'character.json'))
  expect(card.references.map((ref: { kind: string; sha256: string }) => [ref.kind, ref.sha256])).toEqual([['art', splash.sha256], ['face', face.sha256]])
  expect(card.rankerReference.sha256).toEqual({ art: splash.sha256, face: face.sha256 })
  expect(f.run(plan, { check: true }).changedFiles).toBe(0)
  expect(card.rankerPlacement).toMatchObject({ scope: 'dlc', board: 'gen', band: 'T6', label: 'DLC 2', spot: 2 })
})

test('refreshes Quest originals from a pinned release without reading another world or changing a placement', () => {
  const f = fixture('high-fantasy'), master = join(f.work, 'master')
  f.run(examplePlan())
  const record = join(f.root, 'actors/uma-t1-2/character.json'), before = readFileSync(f.indexFile)
  f.put(record, { ...f.read(record), outfitId: 9900, authoringBase: { universe: 'cyberpunk' }, references: [
    { kind: 'art', sourceUniverse: 'cyberpunk', file: '../../../cyberpunk/actors/uma-t1-2/references/pilot.png' },
    { kind: 'legacy-art', file: 'references/original.webp' },
  ] })
  f.put(join(dirname(record), 'references/original.webp'), Buffer.from('fixture original art'))
  const face = Buffer.from('fixture original profile'), sha256 = digest(face), file = 'art/outfit-faces/9900.' + sha256.slice(0, 16) + '.webp'
  f.put(join(master, 'manifest.json'), { art: { images: { 'outfit-faces': { '9900': { path: file } } } }, files: [{ path: file, sha256 }] })
  f.put(join(master, file), face)
  const options = { referencesOnly: true, master: [master] }
  expect(f.run(examplePlan(), { ...options, dryRun: true }).changedFiles).toBeGreaterThan(0)
  expect(readFileSync(record, 'utf8')).toContain('cyberpunk')
  f.run(examplePlan(), options)
  const updated = readFileSync(record, 'utf8')
  expect(updated).not.toContain('cyberpunk')
  expect(updated).toContain('references/original.webp')
  expect(updated).toContain(sha256)
  expect(readFileSync(f.indexFile)).toEqual(before)
  expect(f.run(examplePlan(), { ...options, check: true }).changedFiles).toBe(0)
})
