import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { enemyUnits, rosterBoards, rosterProblems } from './one-roster.mjs'
import { currentWorkspaceFile } from './workspace-layout.mjs'

let content: string, roster: string
const put = (file: string, value: unknown) => {
  const target = join(content, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, typeof value === 'string' ? value : JSON.stringify(value))
}
const member = (board: string) => ({ identity: board + '-1', key: board + '-one', name: 'Demo', folder: `actors/${board}-1`, tier: 'T1', spot: 1,
  album: board === 'uma' ? 'characters' : 'franchise' })
const index = (change: Record<string, unknown> = {}) => put('uma-cyberpunk/roster/ranker/character-index.json', {
  schemaVersion: 1, kind: 'ranker-albums', actorLayout: 'stable-id', history: [],
  officialBoards: rosterBoards.map(id => ({ id, label: id.toUpperCase(), members: [member(id)] })),
  dlcBoards: rosterBoards.map(id => ({ id, label: id.toUpperCase(), members: [] })), ...change })
const row = { id: 'gen-one-outdoors', unitId: 'gen-1', outfit: 'outdoors', image: 'gen-one/base-art-01-v001.png' }

beforeEach(() => {
  content = mkdtempSync(join(tmpdir(), 'one-roster-'))
  roster = join(content, 'uma-cyberpunk/roster')
  index()
  put('uma-cyberpunk/roster/actors/gen-1/character.json', { schemaVersion: 1, kind: 'character', id: 'gen-1' })
  put('uma-cyberpunk/roster/approved/manifest.json', { assets: [row], previousAssets: [] })
})
afterEach(() => rmSync(content, { recursive: true, force: true }))

test('accepts one roster filed by stable identity on the five boards', () => {
  expect(rosterProblems(roster)).toEqual([])
})
test.each(['guest-cast', 'bosses', 'lieutenants', 'human', 'elf', 'devil', 'angel'])('refuses a %s folder', name => {
  mkdirSync(join(roster, name))
  expect(rosterProblems(roster)).toEqual([`${name}/ is a retired folder`])
})
test('refuses a role in the index, on a card or on an approved row', () => {
  index({ roleAlbums: { bosses: [] } })
  put('uma-cyberpunk/roster/actors/gen-1/character.json', { schemaVersion: 1, kind: 'enemy-cast-character', role: 'boss' })
  put('uma-cyberpunk/roster/approved/manifest.json', { assets: [{ ...row, kind: 'lieutenant', source: '../guest-cast/approved/study.json' }] })
  expect(rosterProblems(roster)).toEqual(['the index still has "roleAlbums"', 'actors/gen-1 still has "role"',
    'actors/gen-1 is a "enemy-cast-character"', 'approved: gen-one-outdoors still has "kind"',
    'approved: assets[0].source points to ../guest-cast/approved/study.json'])
})
test('refuses a Heroine on two boards, in another folder or on the enemy ladder', () => {
  const twice = { ...member('gen'), folder: 'bosses/gen-1', album: 'bosses' }
  index({ dlcBoards: rosterBoards.map(id => ({ id, label: id, members: id === 'gen' ? [twice] : [] })) })
  put('uma-cyberpunk/enemies/index.json', { slots: [{ slot: 'outer.queen', unitId: 'gen-1' }] })
  const foes = enemyUnits(join(content, 'uma-cyberpunk/enemies'))
  expect([...foes]).toEqual(['gen-1'])
  expect(rosterProblems(roster, foes)).toEqual(['gen-1 is on two boards', 'gen-1 has the album kind "bosses"',
    'gen-1 is filed in bosses/gen-1', 'gen-1 is also on the enemy board'])
})
test('finds the current picture for a path an older receipt recorded', () => {
  put('uma-cyberpunk/roster/approved/gen-one/base-art-01-v001.png', 'picture')
  put('uma-cyberpunk/roster/ranker/saved-links.json', { schemaVersion: 1, kind: 'saved-character-album-links',
    paths: { 'guest-cast/approved': 'approved', 'guest-cast/lieutenants/approved': 'approved' } })
  const now = join(roster, 'approved/gen-one/base-art-01-v001.png')
  for (const old of ['guest-cast/approved', 'guest-cast/lieutenants/approved', 'approved']) {
    expect(currentWorkspaceFile(content, join(roster, old, 'gen-one/base-art-01-v001.png'))).toBe(now)
  }
})
