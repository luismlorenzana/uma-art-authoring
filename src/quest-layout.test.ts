import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { fileFor, relocatedReviewRedirect } from './gallery-lib.js'
import { migrateQuestLayout } from './quest-layout.js'
import { prepareQuestAlbums } from './quest-albums.js'
import { planQuestPublication } from './quest-publication.js'
import { emptyDerivedRetirements } from './derived-retirements.js'
import { digest } from './private-art.js'
import { encodePortraitPNG } from '../albums/encode-portrait-png.mjs'

it('moves Quest albums and sprite studies by stable ID while preserving reviews and publication keys', async () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'quest-layout-')))
  try {
    const roster = 'uma-quest/roster/'
    const old = 'enemies/cast/tier-1/01-test/same-name'
    const oldSprites = 'enemies/categories/character-sprites/characters/fixture-actor'
    const canonical = 'franchise-cast/fixture-actor'
    const file = (name: string) => join(root, name)
    const put = (name: string, value: Buffer | string | object) => {
      mkdirSync(dirname(file(name)), { recursive: true })
      writeFileSync(file(name), Buffer.isBuffer(value) || typeof value === 'string' ? value : JSON.stringify(value))
    }
    const read = (name: string) => JSON.parse(readFileSync(file(name), 'utf8'))
    const member = { identity: 'fixture-actor', key: 'same-name', name: 'Fixture Actor', folder: old, tier: 'T1', spot: 1 }
    put(roster + 'cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', revision: 1,
      albums: { bosses: [member] }, franchiseBoards: [{ id: 'gen', label: 'GEN', members: [{ ...member, album: 'bosses' }] }] })
    put(roster + old + '/character.json', { id: member.identity, name: member.name, key: member.key })
    put(roster + old + '/brief.md', 'Retired authoring instructions.')
    put(roster + 'cast/authoring-checklist.md', 'Retired authoring checklist.')
    put(roster + old + '/active-study.json', { activeVersion: 'v001', ownerApproved: true })
    const image = encodePortraitPNG(2, 2, new Uint8ClampedArray(16).fill(100))
    const approval = { status: 'approved', by: 'owner', on: '2026-01-01' }
    const asset = { id: 'fixture-village', outfit: 'village', image: 'village.png', sha256: digest(image), width: 2, height: 2, ownerApproved: true, approval }
    put(roster + old + '/v001/village.png', image)
    put(roster + old + '/v001/manifest.json', { fullBodyAssets: [asset] })
    put(roster + old + '/v001/review.html', '<a href="/uma-quest/roster/' + old + '/v001/village.png">Review</a>')
    put(roster + oldSprites + '/active-study.json', { activeVersion: 'v001', ownerApproved: true })
    put(roster + oldSprites + '/v001/village.png', image)
    put(roster + oldSprites + '/v001/manifest.json', { fullBodyAssets: [{ ...asset, id: 'fixture-sprite' }] })
    put('uma-quest/work/farm-style-pilot/lineup.html', '<img src="../../roster/' + old + '/v001/village.png">')
    for (const collection of ['approved', 'enemies/approved', 'enemies/lieutenants/approved']) {
      put(roster + collection + '/manifest.json', { assets: [] })
    }
    const scope = { officialIds: new Set([member.identity, ...Array.from({ length: 199 }, (_, i) => 'fixture-' + i)]), rankerRevision: 1 }
    const before = await planQuestPublication(root, emptyDerivedRetirements, scope)

    expect(migrateQuestLayout(root)).toMatchObject({ actors: 1, filesToMove: 8, supersededDocs: 2, applied: false })
    expect(existsSync(file(roster + canonical))).toBe(false)
    expect(migrateQuestLayout(root, { apply: true }).applied).toBe(true)
    expect(read(roster + 'cast/ranker-albums.json').franchiseBoards[0].members[0]).toMatchObject({ identity: member.identity, folder: canonical })
    expect(existsSync(file(roster + old))).toBe(false)
    expect(existsSync(file(roster + canonical + '/brief.md'))).toBe(false)
    expect(existsSync(file(roster + 'cast/authoring-checklist.md'))).toBe(false)
    expect(read(roster + canonical + '/v001/manifest.json').fullBodyAssets).toEqual([asset])
    expect(fileFor(root, '/high-fantasy/' + old + '/v001/village.png')).toBe(file(roster + canonical + '/v001/village.png'))
    expect(fileFor(root, '/uma-quest/roster/' + oldSprites + '/v001/village.png')).toBe(file(roster + canonical + '/character-sprites/v001/village.png'))
    expect(await relocatedReviewRedirect(root, '/' + roster + old + '/v001/review.html')).toBe('/' + roster + canonical + '/v001/review.html')
    expect(fileFor(root, '/uma-quest/work/farm-style-pilot/lineup.html')).toBe(file('uma-quest/work/farm-style-pilot/lineup.html'))
    expect(fileFor(root, '/' + roster + old + '/owner-private/village.png')).toBeNull()
    expect(readFileSync(file('uma-quest/work/farm-style-pilot/lineup.html'), 'utf8')).toContain('../../roster/' + canonical + '/')
    const after = await planQuestPublication(root, emptyDerivedRetirements, scope)
    expect(after.catalogs).toEqual(before.catalogs)
    expect(after.media).toEqual(before.media)
    expect(prepareQuestAlbums({ work: root })).toMatchObject({ actors: 1, approvedQuestBases: 1 })
    expect(read(roster + canonical + '/character-sprites/inputs.json')).not.toHaveProperty('role')
    put(roster + 'cast/authoring-checklist.md', 'Follow the current Quest workflow in docs/workflows/uma-quest.md.')
    expect(migrateQuestLayout(root, { apply: true })).toMatchObject({ filesToMove: 0, localLinkUpdates: 0, supersededDocs: 0, indexUpdate: false, aliasUpdate: false })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
