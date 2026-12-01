import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { migrateBosses } from './migrate-cyberpunk-bosses.mjs'

test('consolidates boss approvals and overlapping studies with working aliases', (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'boss-migration-')))
  const authoring = join(root, 'character-universes')
  const enemies = join(authoring, 'cyberpunk', 'enemies')
  const boss = 'cast/tier-1/01-rider/unit-one'
  const put = (path, value) => {
    const file = join(enemies, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value))
  }
  const read = (path) => JSON.parse(readFileSync(join(enemies, path), 'utf8'))
  try {
    const character = { id: 'unit-one', uma: { id: 'rider-one' } }
    const pilot = { id: 'pilot', look: 'combat-station', unitId: character.id, sha256: 'pilot', image: 'pilot.png',
      approval: { by: 'owner', status: 'approved' } }
    for (const [role, study] of [['', 'combat study'], ['casual/', 'off-duty study']]) {
      put(role + boss + '/character.json', character)
      put(role + boss + '/v001/prompt.txt', study)
      put(role + boss + '/v001/manifest.json', { study })
      put(role + 'cast/album.json', {})
      put(role + 'approved/album.json', {})
      put(role + 'approved/pilot.png', 'shared pilot')
      put(role + 'categories/combat-sprites/approved/manifest.json', { assets: [] })
      put(role + 'categories/combat-sprites/characters/unit-one/brief.md', study)
    }
    put('approved/manifest.json', { assets: [pilot] })
    const casual = { ...pilot, id: 'quiet', look: 'quarters-front', image: 'quiet.png', sha256: 'quiet', source: `../${boss}/v001/manifest.json` }
    put('casual/approved/quiet.png', 'off-duty approval')
    put('casual/approved/manifest.json', { assets: [pilot, casual], previousAssets: [casual] })
    put('casual/splash-art/manifest.json', { assets: [] })
    put('casual/handoff.md', '# Off-duty history\n\nOriginal approval notes.\n')
    put('casual/categories/combat-sprites/characters/unit-one/brief.md', `[Identity and baseline](../../../../${boss}/character.json)\n`)
    put('approved/publication.json', { looks: [{ id: 'pilot', state: 'published' }], withdrawable: [] })
    put('casual/approved/publication.json', { looks: [{ id: 'quiet', state: 'unpublished', image: 'quiet.png' }], withdrawable: [] })
    put('approved/publication.js', 'window.UMA_PUBLICATIONS.push({ base: null, record: {} });\n')
    const splashStudy = join(root, 'splash-art', 'cyberpunk')
    const oldStudy = join(splashStudy, 'boss-allies', 'unit-one', 'study.json')
    mkdirSync(dirname(oldStudy), { recursive: true })
    writeFileSync(oldStudy, '{}')

    assert.equal(migrateBosses(authoring).status, 'ready')
    assert.equal(read('approved/manifest.json').assets.length, 1)
    try {
      assert.equal(migrateBosses(authoring, true).status, 'migrated')
    } catch (error) {
      if (error.code !== 'EPERM' || error.syscall !== 'symlink') throw error
      assert.equal(read('approved/manifest.json').assets.length, 1)
      assert.equal(realpathSync(oldStudy), oldStudy)
      assert.equal(migrateBosses(authoring).status, 'ready')
      t.skip('This Windows sandbox blocks junction creation. Rollback verified.')
      return
    }
    const movedCasual = { ...casual, kind: 'casual', image: 'off-duty/quiet.png', source: `../${boss}/off-duty/v001/manifest.json` }
    assert.deepEqual(read('approved/manifest.json').assets, [{ ...pilot, kind: 'base' }, movedCasual])
    assert.deepEqual(read(movedCasual.source.slice(3)), { study: 'off-duty study' })
    assert.equal(read('approved/manifest.json').previousAssets.length, 1)
    assert.equal(read('approved/publication.json').counts.unpublished, 1)
    assert.doesNotThrow(() => new Function(readFileSync(join(enemies, 'approved/publication.js'), 'utf8')))
    assert.equal(readFileSync(join(enemies, boss, 'v001/prompt.txt'), 'utf8'), 'combat study')
    const moved = join(enemies, boss, 'off-duty/v001/prompt.txt')
    assert.equal(readFileSync(moved, 'utf8'), 'off-duty study')
    assert.equal(realpathSync(join(enemies, 'casual', boss, 'v001/prompt.txt')), moved)
    assert.equal(read('casual/approved/manifest.json').assets.length, 2)
    assert.equal(realpathSync(oldStudy), join(splashStudy, 'bosses', 'unit-one', 'study.json'))
    const brief = readFileSync(join(enemies, 'categories/combat-sprites/characters/unit-one/off-duty/brief.md'), 'utf8')
    assert(brief.includes('http://127.0.0.1:4323/cyberpunk/enemies/' + boss))
    const handoff = readFileSync(join(enemies, 'off-duty', 'handoff.md'), 'utf8')
    assert(handoff.includes('## Current Bosses workspace') && handoff.includes('Original approval notes.'))
    assert.equal(migrateBosses(authoring, true).status, 'already migrated')
  } finally {
    rmSync(root, { force: true, recursive: true })
  }
})
