// All art and approval records in this test are invented. Never point it at a real owner directory.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { createFarmPrivateAlbum } from './farm-private-album.js'
import { exportFarmSplashSeed } from './farm-private-seed.js'
import { digest, parsePrivatePlan } from './private-art.js'
import { prepareOwnerPackage } from './private-art-owner.js'
import { checkPrivatePackage } from './private-art-publish.js'

const VERSION = '123456abcde0'
const NORMAL = Buffer.from('invented standard image')
function png(width: number) {
  const bytes = Buffer.alloc(32)
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(bytes)
  bytes.write('IHDR', 12)
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(90, 20)
  return bytes
}

it('exports one exact standard splash for both books and lets the owner import, approve and package a replacement', async () => {
  const root = mkdtempSync(join(tmpdir(), 'test-splash-album-'))
  const release = join(root, 'normal'), content = join(root, 'content'), seed = join(content, 'seed')
  const owner = join(root, 'owner'), repo = join(root, 'repo')
  for (const folder of [release, content, owner, repo]) mkdirSync(folder)
  const files: { path: string; sha256: string; bytes: number }[] = []
  function add(path: string, data: Buffer | object) {
    const bytes = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data))
    mkdirSync(dirname(join(release, path)), { recursive: true })
    writeFileSync(join(release, path), bytes)
    const file = { path, sha256: digest(bytes), bytes: bytes.length }
    files.push(file)
    return file
  }
  const scene = { ...add('art/illustrations/invented.1234abcd.webp', NORMAL), id: 'invented-visit', title: 'Invented visit', width: 160, height: 90 }
  const illustrations = Object.fromEntries([1234, 2345].map(characterId => [characterId, add(`art/illustrations/${characterId}.1234abcd.json`,
    { characterId, universe: 'farm-life', scenes: [scene] }).path]))
  const art = add('data/art.1234abcd.json', { illustrations }).path
  const characters = add('data/characters.1234abcd.json', { items: [{ id: 1234, name: 'Invented actor' }] }).path
  writeFileSync(join(release, 'manifest.json'), JSON.stringify({ version: VERSION, art, files, sets: { characters } }))
  const server = createFarmPrivateAlbum
  try {
    expect(exportFarmSplashSeed(content, release, seed, VERSION)).toEqual({ version: VERSION, splashes: 1 })
    const planFile = join(seed, 'plan.json')
    const asset = parsePrivatePlan(JSON.parse(readFileSync(planFile, 'utf8'))).assets[0]!
    expect(asset.sourceSha256).toBe(digest(NORMAL))
    expect(readFileSync(join(seed, asset.sourceFile))).toEqual(NORMAL)
    const viewer = server({ seed, ownerRoot: owner, repoRoot: repo })
    try {
      await new Promise<void>(done => { viewer.listen(0, '127.0.0.1', done) })
      const base = 'http://127.0.0.1:' + (viewer.address() as AddressInfo).port
      const get = async (path: string) => fetch(base + path, { signal: AbortSignal.timeout(5_000), headers: { Connection: 'close' } })
      const post = (path: string, body?: Uint8Array, origin = base) => fetch(base + path, { method: 'POST', body: body ? Uint8Array.from(body) : undefined,
        signal: AbortSignal.timeout(5_000), headers: { Connection: 'close', Origin: origin, ...(body ? { 'Content-Type': 'image/png' } : {}) } })
      expect((await get('/items')).headers.get('cache-control')).toBe('private, no-store')
      expect((await get('/variant/' + asset.slot)).status).toBe(404)
      expect((await post('/import/' + asset.slot, png(160), 'https://other.example')).status).toBe(403)
      expect((await post('/import/' + asset.slot, png(161))).status).toBe(400)
      expect((await post('/import/' + asset.slot, png(160))).status).toBe(200)
      expect(await (await get('/state/' + asset.slot)).json()).toEqual({ present: true, invalid: false, approved: false })
      expect((await post('/approve/' + asset.slot)).status).toBe(200)
      expect(await (await get('/state/' + asset.slot)).json()).toEqual({ present: true, invalid: false, approved: true })
      expect(Buffer.from(await (await get('/variant/' + asset.slot)).arrayBuffer())).toEqual(png(160))
    } finally { await new Promise<void>((resolve, reject) => viewer.close(error => error ? reject(error) : resolve())) }
    const outbox = join(root, 'private-art-outbox')
    expect(prepareOwnerPackage({ planFile, sourceRoot: seed, ownerRoot: owner, approvalsFile: 'approvals.json', outbox, repoRoot: repo })).toEqual({ packaged: 1, waiting: 0 })
    expect(checkPrivatePackage(outbox).assets.map(item => item.sourceSha256)).toEqual([digest(NORMAL)])
  } finally { rmSync(root, { recursive: true, force: true }) }
}, 20_000)
