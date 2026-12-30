import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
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

it.each(['character-sprites','combat-sprites','duo-splash'])('rejects %s before writing', category => {
  const content = mkdtempSync(join(tmpdir(), 'album-preparation-'))
  temporary.push(content)
  const work=join(content,'workspace')
  mkdirSync(join(work,'farm-life/ranker'),{recursive:true})
  writeFileSync(join(work,'farm-life/ranker/character-index.json'),index)
  const run=spawnSync(process.execPath,['--import','tsx','tools/prepare-character-categories.ts','--universe','farm-life','--category',category],{
    cwd:root,env:{...process.env,UMA_ART_CONTENT:content,UNIVERSES_DIR:work},encoding:'utf8'
  })
  expect(run.status).toBe(1)
  expect(run.stderr).toContain('retired')
  expect(existsSync(join(work,'farm-life/categories'))).toBe(false)
  expect(existsSync(join(work,'farm-life/actors'))).toBe(false)
})
