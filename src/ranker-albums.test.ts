import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { test, expect } from 'vitest'
import { rankerAlbumSlots } from './ranker-albums.js'
import { galleryPage } from './gallery-pages.js'
import { albumIndexFile, mainTiers, type RankerAlbumIndex } from './ranker-album-data.js'

function examplePlan() {
  const ids = ['uma', 'human', 'elf', 'tiefling', 'aasimar', 'enemies']
  return { rankerCanon: { schemaVersion: 1, revision: 1, publishedAt: '2026-01-01T00:00:00Z', lanes: ids.map((id, i) => ({
    id, shortlist: [], notUsing: [], tiers: id === 'enemies' ? [] : [...mainTiers].reverse().map((tier, j) => ({
      tier, slots: Array.from({ length: 10 }, (_, k) => {
        const spot = 10 - k, identity = ['fixture', id, j, k].join('-')
        return { spot, pick: { id: identity, identity, name: 'Fixture ' + spot, franchise: i === 0 ? 'uma' : 'example', characterId: 900 + j * 10 + k, outfitId: 9900 + j * 10 + k } }
      }),
    })),
  })) } }
}

test('joins each of the five album picks by exact tier and spot, regardless of input order', () => {
  const plan = examplePlan()
  const result = rankerAlbumSlots(plan)
  expect(result.slots).toHaveLength(50)
  expect(result.slots[0]).toMatchObject({ tier: 'T1', spot: 1 })
  expect(result.slots[0]?.picks.tieflings.identity).toBe('fixture-tiefling-4-9')
  plan.rankerCanon.lanes[2]!.tiers[0]!.slots.pop()
  expect(() => rankerAlbumSlots(plan)).toThrow('aligned')
})

test('shows split albums, old direct links, and a closed Unranked section', () => {
  const work = mkdtempSync(join(tmpdir(), 'ranker-album-'))
  const root = join(work, 'cyberpunk', 'cast')
  mkdirSync(root, { recursive: true })
  const fighter = { identity: 'fixture-elf', key: 'fixture-elf', name: 'Fixture Elf', tier: 'T2',
    folder: 'enemies/lieutenants/cast/tier-1/01-fixture/fixture-elf' }
  const retired = { identity: 'fixture-retired', key: 'fixture-retired', name: 'Fixture Retired', tier: 'Unranked', folder: 'characters/fixture-retired' }
  const index: RankerAlbumIndex = { schemaVersion: 1, kind: 'ranker-albums', revision: 1, publishedAt: '2026-01-01',
    albums: { characters: [retired], bosses: [], elves: [fighter], tieflings: [], aasimar: [], lieutenants: [fighter] } }
  writeFileSync(join(root, albumIndexFile), JSON.stringify(index))
  const page = (path: string) => galleryPage({ work, art: '', enemy: '' }, '/gallery/cyberpunk' + path, new URLSearchParams())
  expect(page('')).toContain('/character-art/uma-cyberpunk/devil')
  expect(page('/elves')).toContain('Lieutenant (Tanks)')
  expect(page('/lieutenants/fixture-elf')).toContain('Fixture Elf')
  expect(page('/characters')).toContain('<details class="tier unranked" data-tier><summary>Unranked (1)</summary>')
  const quest = join(work, 'high-fantasy', 'cast')
  mkdirSync(quest, { recursive: true })
  writeFileSync(join(quest, albumIndexFile), JSON.stringify(index))
  const questPage = (path: string) => galleryPage({ work, art: '', enemy: '' }, '/gallery/high-fantasy' + path, new URLSearchParams())
  expect(questPage('/lieutenants')).toContain('<h1>Lieutenants</h1>')
  expect(questPage('/lieutenants/fixture-elf')).toContain('/character-art/uma-quest/lieutenants">Lieutenants</a>')
  expect(questPage('/elves')).toContain('<h1>Elf</h1>')
})
