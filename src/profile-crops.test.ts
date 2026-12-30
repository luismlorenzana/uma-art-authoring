import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, test } from 'vitest'
import { galleryPage } from './gallery-pages.js'
import { mediaFile } from './gallery-data.js'
import { sha256 } from './lib.js'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lL0AAAAASUVORK5CYII=', 'base64')

test.each([
  ['uma-farm', 'characters', 'spring', 'farm-work', 'magical-transformation-var01'],
  ['uma-cyberpunk', 'characters', 'outdoors', 'mechanic-work', 'armor'],
  ['uma-quest', 'franchise-cast', 'spring', 'work-outfit', 'knight-armor'],
])('serves only actor-level emotes and never falls back to wardrobe crops for %s', (world, collection, seasonal, date, combat) => {
  const work = mkdtempSync(join(tmpdir(), 'expression-gallery-'))
  try {
    const put = (rel: string, value: unknown) => {
      const file = join(work, world, 'roster', rel)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, Buffer.isBuffer(value) ? value : JSON.stringify(value))
      return file
    }
    const folder = collection + '/fixture-actor'
    const profile = folder + '/dialogue-portraits/profile-crops'
    const member = { identity: 'fixture-actor', key: 'fixture-actor', name: 'Fixture Actor', folder, tier: 'T1', spot: 1,
      album: collection === 'franchise-cast' ? 'franchise' : 'characters' }
    put('cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', revision: 2,
      franchiseBoards: [{ id: 'uma', label: 'UMA', tierLabels: { T1: 'Tier 1' }, members: [member] }] })
    const selected = { version: 'v002', approval: { status: 'approved', by: 'owner', sha256: sha256(png) } }
    const manifest = { schemaVersion: 1, kind: 'profile-crops', actorId: member.identity, outfits: {
      [combat]: { title: 'Combat Outfit', crops: { neutral: selected } },
      [date]: { title: 'Date Outfit', crops: { tender: selected, flustered: selected, neutral: selected } },
      [seasonal]: { title: 'Seasonal Outfit', crops: { happy: selected, neutral: selected,
        shy: selected, thinking: { version: 'v002' }, worried: selected, pouting: { ...selected, version: '../v002' } } },
    } }
    put(profile + '/index.json', manifest)
    for (const [outfit, expressions] of [[seasonal, ['neutral', 'happy', 'thinking', 'worried']],
      [date, ['neutral', 'flustered', 'tender']], [combat, ['neutral']]] as const) {
      for (const expression of expressions) put(`${profile}/${outfit}/v002/${expression}.png`, png)
    }
    const url = `/character-art/${world}/uma/fixture-actor/expressions`
    const render = () => galleryPage({ work, art: work, enemy: work }, url, new URLSearchParams())!
    const page = render()
    expect(page).toContain('aria-current="page">Expressions')
    expect(page).not.toContain('Archived outfit portraits')
    expect(page).not.toContain('/profile-crops/')
    expect(page).toContain('No current Spring expressions yet.')
    const emotes = folder + '/dialogue-portraits/emotes'
    const set = { schemaVersion: 1, kind: 'face-emotes', actorId: member.identity, emotes: {
      thinking: selected, neutral: selected, happy: selected, tender: { version: 'v002' }, alternate: selected,
    } }
    put(emotes + '/index.json', set)
    for (const expression of ['neutral', 'thinking', 'tender', 'alternate']) put(`${emotes}/v002/${expression}.png`, png)
    put(`${emotes}/v002/happy.png`, Buffer.concat([png, Buffer.from('changed')]))
    const active = render()
    expect(active).toContain('No current Spring expressions yet.')
    expect(active).not.toContain('Archived outfit portraits')
    expect(active).not.toContain('/profile-crops/')
    expect(active).not.toContain("thinking.png")
    const emote = [world, 'roster', ...emotes.split('/'), 'v002', 'thinking.png']
    expect(active).not.toContain('/_gallery/media/work/' + emote.join('/'))
    expect(mediaFile(work, emote)).toBeNull()

    put(emotes + '/index.json', { ...set, actorId: 'another-actor' })
    put(profile + '/index.json', { ...manifest, actorId: 'another-actor' })
    expect(render()).toContain('No current Spring expressions yet.')
  } finally { rmSync(work, { recursive: true, force: true }) }
})
