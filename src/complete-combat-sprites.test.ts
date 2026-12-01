import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { parseCompleteSpriteBundle, QUARTER_VIEWS } from './complete-combat-sprites.js'
import { spriteAlbum } from './combat-sprites.js'
import { galleryPage } from './gallery-pages.js'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jCioAAAAASUVORK5CYII=', 'base64')
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
const folders: string[] = []
afterEach(() => { for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true }) })
function fixture(): any {
  const clip = { frames: [{ frame: 'ready', ms: 100 }, { frame: 'ready', ms: 200 }], loop: false,
    events: [{ frame: 1, cue: 'pulse-1', atMs: 100 }], durationMs: 300 }
  return { schemaVersion: 2, kind: 'complete-character-animation-bundle', universe: 'cyberpunk',
    character: 'synthetic-actor', version: 'v001', status: 'draft', cell: [1, 1], foot: [0, 0],
    figureHeight: 1, reviewHeight: 64, views: [...QUARTER_VIEWS], wholeCharacterCelsOnly: true, modularLayers: false,
    sources: [{ label: 'Approved export', sha256: digest(png) }],
    pages: { complete: { file: 'pages/complete.png', width: 1, height: 1, bytes: png.length, sha256: digest(png) } },
    sets: [{ id: 'full-sprite', label: 'Complete sprite', frames: Object.fromEntries(QUARTER_VIEWS.map(view => [view,
      { ready: { page: 'complete', rect: [0, 0, 1, 1], file: 'frames/ready.png', sha256: digest(png) } }])),
      clips: Object.fromEntries(['idle', 'walk', 'settle', 'attack', 'hurt', 'rig-break', 'down'].map(action => [action, structuredClone(clip)])) }] }
}
it('retains quarter views, complete cels, exact clip timings and contact cues', () => {
  const parsed = parseCompleteSpriteBundle(fixture())
  expect(parsed.views).toEqual(QUARTER_VIEWS)
  expect(parsed.sets[0]!.clips.attack!.events).toEqual([{ frame: 1, cue: 'pulse-1', atMs: 100 }])
  expect(parsed.sets[0]!.frames['rear-right'].ready!.rect).toEqual([0, 0, 1, 1])
})
it('rejects missing quarter cels, modular layers, partial rectangles and changed cue timing', () => {
  const missing = fixture(); delete missing.sets[0].frames['rear-left']
  expect(() => parseCompleteSpriteBundle(missing)).toThrow(/rear-left/)
  const cardinal = fixture(); cardinal.views = ['S', 'W', 'N', 'E']
  expect(() => parseCompleteSpriteBundle(cardinal)).toThrow(/views/)
  const modular = fixture(); modular.sets[0].frames['front-left'].ready.layers = []
  expect(() => parseCompleteSpriteBundle(modular)).toThrow(/front-left/)
  const crop = fixture(); crop.sets[0].frames['rear-right'].ready.rect[2] = 0
  expect(() => parseCompleteSpriteBundle(crop)).toThrow(/rect/)
  const timing = fixture(); timing.sets[0].clips.attack.events[0].atMs = 101
  expect(() => parseCompleteSpriteBundle(timing)).toThrow(/atMs/)
  const clip = fixture(); delete clip.sets[0].clips.hurt
  expect(() => parseCompleteSpriteBundle(clip)).toThrow(/clips/)
})
it('shows only exact owner-approved v2 exports in albums and blocks tampered exports', () => {
  const work = mkdtempSync(join(tmpdir(), 'complete-sprite-album-')); folders.push(work)
  const category = join(work, 'cyberpunk/categories/combat-sprites/characters/synthetic-actor')
  const folder = join(category, 'v001'), bundle = fixture()
  function put(path: string, value: object | Buffer) {
    const file = join(folder, path); mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, Buffer.isBuffer(value) ? value : JSON.stringify(value))
  }
  put('bundle.json', bundle); put('pages/complete.png', png); put('asset-placements.json', {})
  writeFileSync(join(category, 'active-bundle.json'), JSON.stringify({ schemaVersion: 1, version: 'v001' }))
  const album = () => spriteAlbum(work, category, 'synthetic-actor')
  expect(album()).toBeNull()
  // A status label alone does not approve exact v2 exports.
  bundle.status = 'approved'; put('bundle.json', bundle)
  expect(album()).toBeNull()
  const approval = { schemaVersion: 1, status: 'approved', scope: 'complete-sprite-art-and-album',
    character: 'synthetic-actor', version: 'v001', hashes: Object.fromEntries(['bundle.json', 'asset-placements.json', 'pages/complete.png']
      .map(file => [file, digest(readFileSync(join(folder, file)))])) }
  put('approval.json', approval)
  expect(album()?.bundle.status).toBe('approved')
  const roster = join(work, 'cyberpunk/cast/roster.json'); mkdirSync(dirname(roster), { recursive: true })
  writeFileSync(roster, JSON.stringify({ characters: [{ name: 'Synthetic Actor', tier: 'T1', record: '../characters/synthetic-actor/character.json' }] }))
  const html = galleryPage({ work, art: work, enemy: work }, '/gallery/cyberpunk/characters/synthetic-actor', new URLSearchParams('view=combat-sprites'))
  expect(html).toContain('Approved bundle')
  expect(html).toContain('value="rear-left"')
  expect(html).toContain('Loadout<select')
  expect(html).not.toContain('South · front')
  put('asset-placements.json', { changed: true })
  expect(album()).toBeNull()
  put('asset-placements.json', {})
  const corrupt = Buffer.from(png); corrupt[corrupt.length - 1] = corrupt[corrupt.length - 1]! ^ 1
  put('pages/complete.png', corrupt)
  expect(() => album()).toThrow(/hash mismatch/)
})
