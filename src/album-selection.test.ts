import { expect, test } from 'vitest'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { legacyAddress, rendition } from './album-selection.js'
import { ART_UNIVERSES } from './art-taxonomy.js'
import { artId, parseArtObjectKey, verifyArtPair } from './art-address.js'
import { baseCatalog, retiredSelection } from './gallery-published.js'

test('stale refreshes hide retired wardrobe while ceremony and other games survive', () => {
  const folder = mkdtempSync(join(tmpdir(), 'album-v2-'))
  mkdirSync(join(folder,'base-art'))
  const file = join(folder,'base-art','uma-farm.json')
  const game = ART_UNIVERSES.find(x=>x.id==='uma-farm')!
  const retained = { outfit: 'ceremony', sha256: 'c'.repeat(64) }
  const sha256 = 'e'.repeat(64)
  writeFileSync(file,JSON.stringify({ albums: { demo: [{outfit:'wedding',sha256}, retained] } }))
  const filtered = baseCatalog(folder,game.legacy)!
  expect(filtered.albums.demo).toEqual([retained])
  writeFileSync(file, JSON.stringify({ ...filtered, albums: { demo: [{sha256},retained] } }))
  expect(baseCatalog(folder,game.legacy)?.albums.demo).toEqual([retained])
  expect(retiredSelection('uma-quest',{title:'Wedding',sha256:'',path:''})).toBe(false)
})

test('same album across roster order and import spellings', () => {
  for(const game of ART_UNIVERSES) {
    const album = (id:string) => legacyAddress(game.id,id,'sleepwear','base')!
    const ids = ['demo-1','demo-2']
    expect(ids.map(album).map(artId)).toEqual(ids.slice().reverse().map(album).map(artId).reverse())
    const base = album(ids[0]!)
    const splash = legacyAddress(game.id,ids[0]!,'pajamas','splash')!
    verifyArtPair(base,splash)
    expect(()=>verifyArtPair(album(ids[1]!),splash)).toThrow()
    expect(parseArtObjectKey(rendition(base,'a'.repeat(64)).objectKey).address).toEqual(base)
    expect(legacyAddress(game.id,ids[0]!,'04','base')).toBeUndefined()
  }
})
