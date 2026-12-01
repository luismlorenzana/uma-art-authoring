import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { staticSpriteAlbum } from './static-combat-sprites.js'
import { galleryPage } from './gallery-pages.js'
import { QUARTER_VIEWS } from './complete-combat-sprites.js'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jCioAAAAASUVORK5CYII=', 'base64')
const digest = (b: Buffer) => createHash('sha256').update(b).digest('hex')
const folders: string[] = []
afterEach(() => { for (const f of folders.splice(0)) rmSync(f, { recursive: true, force: true }) })
function fixture() {
  const work = mkdtempSync(join(tmpdir(), 'static-sprite-album-')); folders.push(work)
  const category = join(work, 'cyberpunk/categories/combat-sprites/characters/synthetic-actor'), version = join(category, 'v001')
  const put = (f: string, v: object | Buffer) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, Buffer.isBuffer(v) ? v : JSON.stringify(v)) }
  const frames = QUARTER_VIEWS.map(view => ({ view, file: 'frames/' + view + '.png', sha256: digest(png), rect: { x: 0, y: 0, width: 1, height: 1 }, pivot: { x: 0, y: 0 } }))
  const assets = frames.map(f => ({ id: f.view, image: 'previews/' + f.view + '.png', title: f.view, nativeCel: f.file, nativeCelSha256: f.sha256, view: f.view, approval: { status: 'approved', by: 'owner' } }))
  const bundle: any = { schemaVersion: 1, kind: 'whole-character-static-sprite-studies', character: 'synthetic-actor', version: 'v001', status: 'approved', animation: false, modularLayers: false,
    views: [...QUARTER_VIEWS], cell: [1, 1], foot: [0, 0], sets: [{ setId: 'unarmed-base', family: 'base', status: 'approved', ownerApproved: true, bodyNativeHeight: 1, atlas: 'sets/base.png', atlasSha256: digest(png), frames }] }
  const manifest: any = { unitId: 'synthetic-actor', review: { status: 'approved' }, staticBundle: 'bundle.json', fullBodyAssets: assets }
  put(join(work, 'cyberpunk/cast/roster.json'), { characters: [{ name: 'Synthetic Actor', tier: 'T1', record: '../characters/synthetic-actor/character.json' }] })
  put(join(category, 'active-study.json'), { activeVersion: 'v001', ownerApproved: true })
  put(join(version, 'bundle.json'), bundle); put(join(version, 'manifest.json'), manifest); put(join(version, 'sets/base.png'), png)
  for (const f of frames) { put(join(version, f.file), png); put(join(version, 'previews/' + f.view + '.png'), png) }
  return { work, category, version, put, bundle, manifest, album: () => staticSpriteAlbum(work, category, 'synthetic-actor'), page: () => galleryPage({ work, art: work, enemy: work }, '/gallery/cyberpunk/characters/synthetic-actor', new URLSearchParams('view=combat-sprites'))! }
}
it('shows explicitly approved static quarter cels as poses, without inventing animation clips', () => {
  const f = fixture(), data = f.album()!
  expect(data.bundle.sets[0]!.label).toBe('Unarmed base')
  expect(Object.keys(data.bundle.sets[0]!.frames)).toEqual(QUARTER_VIEWS)
  expect(data.bundle.sets[0]).not.toHaveProperty('clips')
  const html = f.page()
  expect(html).toContain('Approved static poses')
  expect(html).toContain('Pose<select')
  expect(html).toContain('value="rear-right"')
  expect(html).not.toContain('id="combat-sprite-play"')
  expect(html).not.toContain('id="combat-sprite-clip"')
  expect(html).not.toContain('<img')
  expect(html).not.toContain('class="work-grid"')
  expect(html).toContain('<details class="sprite-source-archive">')
  expect(html).not.toContain('<details class="sprite-source-archive" open')
})
it('does not interpret an approved source image or a pointer flag as native-pose approval', () => {
  const f = fixture()
  f.manifest.fullBodyAssets = [{ image: 'sets/base.png', approval: { status: 'approved', by: 'owner' } }]
  f.put(join(f.version, 'manifest.json'), f.manifest)
  expect(f.album()).toBeNull()
  expect(f.page()).toContain('No approved sprite bundle or four-view poses yet.')
  expect(f.page()).not.toContain('<img')
})
it('rejects altered pixels, missing quarter views, character mixups and invalid pivots', () => {
  const f = fixture()
  f.bundle.character = 'another-actor'; f.put(join(f.version, 'bundle.json'), f.bundle)
  expect(f.album).toThrow(/different character/)
  f.bundle.character = 'synthetic-actor'; f.bundle.sets[0].frames.pop(); f.put(join(f.version, 'bundle.json'), f.bundle)
  expect(f.album).toThrow(/missing a quarter/)
  const valid = fixture(); valid.bundle.sets[0].frames[0].pivot.x = 1; valid.put(join(valid.version, 'bundle.json'), valid.bundle)
  expect(valid.album).toThrow(/pivot/)
  const changed = fixture(); changed.put(join(changed.version, 'sets/base.png'), Buffer.concat([png, Buffer.from([0])]))
  expect(changed.album).toThrow(/atlas hash/)
})
it('keeps source-file cards out of original-character sprite albums too', () => {
  const f = fixture(), collection = join(f.work, 'cyberpunk/originals/synthetic-cast'), own = join(collection, 'rulers/court/one')
  f.put(join(collection, 'collection.json'), { schemaVersion: 1, kind: 'original-character-collection', id: 'synthetic-cast', title: 'Synthetic Cast',
    ranks: [{ id: 'rulers', label: 'Rulers', singular: 'Ruler' }], courts: [{ id: 'court', title: 'Court' }], characters: [{ id: 'one', name: 'One', rank: 'rulers', court: 'court' }] })
  const category = join(own, 'categories/combat-sprites')
  f.put(join(category, 'active-study.json'), { activeVersion: 'v001' })
  f.put(join(category, 'v001/approved-source.png'), png); f.put(join(category, 'v001/draft-source.png'), png)
  f.put(join(category, 'v001/manifest.json'), { fullBodyAssets: [{ image: 'approved-source.png', approval: { status: 'approved', by: 'owner' } }, { image: 'draft-source.png' }] })
  const html = galleryPage({ work: f.work, art: f.work, enemy: f.work }, '/gallery/cyberpunk/originals/synthetic-cast/rulers/one', new URLSearchParams('view=combat-sprites'))!
  expect(html).toContain('approved-source.png'); expect(html).not.toContain('draft-source.png')
  expect(html).not.toContain('<img'); expect(html).toContain('sprite-source-archive')
})
