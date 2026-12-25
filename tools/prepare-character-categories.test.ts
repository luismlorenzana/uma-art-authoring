import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it } from 'vitest'

/** An installed roster of 200: five boards, four tiers, ten spots. */
const officialBoards = ['uma', 'gen', 'group-4', 'group-3', 'group-5'].map(id => ({ id, label: id.toUpperCase(),
  members: ['T1', 'T2', 'T3', 'T4'].flatMap(tier => Array.from({ length: 10 }, (_, i) => {
    const identity = [id, tier.toLowerCase(), i + 1].join('-')
    return { identity, key: identity, name: 'Resident ' + identity, folder: 'actors/' + identity, tier, spot: i + 1, album: id === 'uma' ? 'characters' : 'franchise' }
  })) }))
const index = JSON.stringify({ schemaVersion: 1, kind: 'ranker-albums', actorLayout: 'stable-id', revision: 1, officialBoards, dlcBoards: [] })
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const temporary: string[] = []
afterEach(() => { for (const folder of temporary.splice(0)) rmSync(folder, { recursive: true, force: true }) })

it('prepares all 200 sprite studies without copying images or overwriting later authored work, and checks missing files without writing', () => {
  const content = mkdtempSync(join(tmpdir(), 'farm-sprite-preparation-')); temporary.push(content)
  const work = join(content, 'authoring/character-universes'), farm = join(work, 'farm-life')
  mkdirSync(join(farm, 'ranker'), { recursive: true })
  writeFileSync(join(farm, 'ranker/character-index.json'), index)
  const run = (...flags: string[]) => spawnSync(process.execPath, ['--import', 'tsx', 'tools/prepare-character-categories.ts', '--universe', 'farm-life', '--category', 'character-sprites', ...flags], { cwd: root, env: { ...process.env, UMA_ART_CONTENT: content, UNIVERSES_DIR: work }, encoding: 'utf8' })
  const category = join(farm, 'categories/character-sprites')
  expect(run('--check').status).toBe(1)
  expect(existsSync(category)).toBe(false)
  expect(run('--dry-run').status).toBe(0)
  expect(existsSync(category)).toBe(false)
  const prepared = run()
  expect(prepared.status, prepared.stderr).toBe(0)
  expect(prepared.stdout).toContain('601 files created')
  expect(readdirSync(join(farm, 'actors'))).toHaveLength(200)
  expect(existsSync(join(farm, 'categories/pajama-outfits'))).toBe(false)
  const first = join(farm, 'actors/gen-t1-1/categories/character-sprites')
  expect(JSON.parse(readFileSync(join(first, 'active-study.json'), 'utf8')).ownerApproved).toBe(false)
  expect(JSON.parse(readFileSync(join(first, 'v001/manifest.json'), 'utf8')).fullBodyAssets).toEqual([])
  expect(readFileSync(join(first, 'brief.md'), 'utf8')).not.toContain('married-life handoff')
  expect(readdirSync(join(first, 'v001'))).toEqual(['manifest.json'])
  writeFileSync(join(first, 'active-study.json'), JSON.stringify({ activeVersion: 'v002', ownerApproved: true }))
  writeFileSync(join(first, 'v001/manifest.json'), JSON.stringify({ fullBodyAssets: [{ id: 'authored' }] }))
  expect(run().stdout).toContain('0 files created')
  expect(JSON.parse(readFileSync(join(first, 'active-study.json'), 'utf8')).activeVersion).toBe('v002')
  expect(JSON.parse(readFileSync(join(first, 'v001/manifest.json'), 'utf8')).fullBodyAssets[0].id).toBe('authored')
  expect(run('--check').status).toBe(0)
  rmSync(join(first, 'brief.md'))
  expect(run('--check').status).toBe(1)
  expect(existsSync(join(first, 'brief.md'))).toBe(false)
}, 60000)

it('prepares only Combat Sprites for Cyberpunk, in each character’s own album', () => {
  const content = mkdtempSync(join(tmpdir(), 'cyberpunk-sprite-preparation-')); temporary.push(content)
  const work = join(content, 'authoring/character-universes'), cyberpunk = join(work, 'cyberpunk')
  mkdirSync(join(cyberpunk, 'ranker'), { recursive: true })
  writeFileSync(join(cyberpunk, 'ranker/character-index.json'), index)
  const run = (...flags: string[]) => spawnSync(process.execPath, ['--import', 'tsx', 'tools/prepare-character-categories.ts', '--universe', 'cyberpunk', ...flags], { cwd: root, env: { ...process.env, UMA_ART_CONTENT: content, UNIVERSES_DIR: work }, encoding: 'utf8' })
  const retired = run('--category', 'weapons')
  expect(retired.status).toBe(1)
  expect(retired.stderr).toContain('Choose an additional category supported by this universe')
  const prepared = run()
  expect(prepared.status, prepared.stderr).toBe(0)
  expect(readdirSync(join(cyberpunk, 'categories'))).toEqual(['combat-sprites'])
  for (const { members } of officialBoards) for (const { folder } of members) expect(readdirSync(join(cyberpunk, folder, 'categories'))).toEqual(['combat-sprites'])
}, 60000)
