import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { approveCompleteSpriteAlbum } from './sprite-album-registration.js'
import { spriteAlbum } from './combat-sprites.js'
import { QUARTER_VIEWS } from './complete-combat-sprites.js'
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jCioAAAAASUVORK5CYII=', 'base64')
const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex'), folders: string[] = []
afterEach(() => { for (const f of folders.splice(0)) rmSync(f, { recursive: true, force: true }) })
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'approve-complete-sprites-')); folders.push(root)
  const source = join(root, 'review'), category = join(root, 'work/cyberpunk/categories/combat-sprites/characters/synthetic-actor')
  const put = (f: string, v: object | Buffer) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, Buffer.isBuffer(v) ? v : JSON.stringify(v)) }
  const clip = { frames: [{ frame: 'ready', ms: 150 }], loop: false, events: [{ frame: 0, cue: 'contact', atMs: 0 }], durationMs: 150 }
  const bundle: any = { schemaVersion: 2, kind: 'complete-character-animation-bundle', universe: 'cyberpunk', character: 'synthetic-actor', version: 'v001', status: 'draft', cell: [1, 1], foot: [0, 0], figureHeight: 1, reviewHeight: 64,
    views: [...QUARTER_VIEWS], wholeCharacterCelsOnly: true, modularLayers: false, sources: [{ label: 'Synthetic template', sha256: hash(png) }],
    pages: { atlas: { file: 'pages/atlas.png', sha256: hash(png), bytes: png.length, width: 1, height: 1 } },
    sets: [{ id: 'complete-loadout', label: 'Complete loadout', frames: Object.fromEntries(QUARTER_VIEWS.map(view => [view, { ready: { page: 'atlas', rect: [0, 0, 1, 1], file: 'frames/ready.png', sha256: hash(png) } }])),
      clips: Object.fromEntries(['idle', 'walk', 'settle', 'attack', 'hurt', 'rig-break', 'down'].map(k => [k, structuredClone(clip)])) }] }
  put(join(source, 'bundle.json'), bundle); put(join(source, 'asset-placements.json'), { status: 'draft' }); put(join(source, 'pages/atlas.png'), png); put(join(source, 'frames/ready.png'), png)
  const recipe: any = { schemaVersion: 1, reviewed: { directory: source, bundleSha256: hash(readFileSync(join(source, 'bundle.json'))), placementsSha256: hash(readFileSync(join(source, 'asset-placements.json'))) },
    album: { directory: category, character: 'synthetic-actor', version: 'v002' }, owner: { statement: 'These exact exports are approved.', date: '2026-01-01', timeZone: 'UTC' }, bindings: { role: 'synthetic', form: 'standard', equipment: 'fixed-loadout' } }
  return { root, source, category, put, bundle, recipe }
}
it('previews then registers only pinned complete cels, preserving source bytes and clip timing', () => {
  const f = fixture(), before = readFileSync(join(f.source, 'bundle.json'))
  expect(approveCompleteSpriteAlbum(f.recipe, f.root, { dryRun: true }).counts).toEqual({ loadouts: 1, cels: 4, atlasPages: 1 })
  expect(existsSync(f.category)).toBe(false)
  const approved = approveCompleteSpriteAlbum(f.recipe, f.root), folder = approved.folder
  expect(spriteAlbum(join(f.root, 'work'), f.category, 'synthetic-actor')?.bundle.version).toBe('v002')
  expect(readFileSync(join(folder, 'pages/atlas.png'))).toEqual(png)
  expect(readFileSync(join(folder, 'frames/ready.png'))).toEqual(png)
  expect(readFileSync(join(f.source, 'bundle.json'))).toEqual(before)
  expect(JSON.parse(readFileSync(join(folder, 'bundle.json'), 'utf8')).sets).toEqual(f.bundle.sets)
  expect(JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8')).fullBodyAssets).toEqual([])
  expect(() => approveCompleteSpriteAlbum(f.recipe, f.root)).toThrow(/fresh/)
})
it('rejects missing verdicts, mismatched identities and changed hashes before creating an album', () => {
  const f = fixture(), missing = structuredClone(f.recipe); missing.owner.statement = ''
  expect(() => approveCompleteSpriteAlbum(missing, f.root)).toThrow(/recipe/)
  const wrong = structuredClone(f.recipe); wrong.album.character = 'another-actor'
  expect(() => approveCompleteSpriteAlbum(wrong, f.root)).toThrow(/different character/)
  const changed = structuredClone(f.recipe); changed.reviewed.bundleSha256 = 'a'.repeat(64)
  expect(() => approveCompleteSpriteAlbum(changed, f.root)).toThrow(/hash changed/)
  f.put(join(f.source, 'frames/ready.png'), Buffer.concat([png, Buffer.from([0])]))
  expect(() => approveCompleteSpriteAlbum(f.recipe, f.root)).toThrow(/hash changed/)
  expect(existsSync(f.category)).toBe(false)
})
