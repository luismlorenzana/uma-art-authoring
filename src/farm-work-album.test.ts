import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { installFarmWorkSplash, installKimonoConfession } from './farm-work-album.js'
import { farmKimonoConfessionSplash, kimonoLovingReference, lockKimonoConfessionComposition } from './farm-kimono-confession.js'
import { digest } from './private-art.js'

const album = 'uma-farm/roster/franchise-cast/test-wearer/splash-art'
const scene = 'farm-work-cooldown'
const filename = `${scene}.png`

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'farm-work-album-test-'))
  const png = (marker: number) => {
    const buffer = Buffer.alloc(33, marker)
    Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(buffer)
    buffer.writeUInt32BE(1672, 16)
    buffer.writeUInt32BE(941, 20)
    return buffer
  }
  const old = png(1), candidate = png(2), other = png(3)
  const prior = digest(old), sha256 = digest(candidate)
  const put = (file: string, value: Buffer | object) => {
    const target = join(root, album, file)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, Buffer.isBuffer(value) ? value : JSON.stringify(value))
  }
  const read = (file: string) => readFileSync(join(root, album, file))
  put('active-study.json', { activeVersion: 'v001', ownerApproved: true })
  put(`v001/${filename}`, old)
  put('v001/other.png', other)
  put('v001/manifest.json', { assets: [
    { id: `test-wearer-${scene}`, scene, image: filename, sha256: prior,
      approval: { status: 'approved', by: 'owner', imageSha256: prior } },
    { id: 'other', scene: 'other', image: 'other.png', sha256: digest(other) },
  ] })
  put(`${scene}/v002/candidate/study.json`, { actorId: 'test-wearer' })
  put(`${scene}/v002/candidate/${filename}`, candidate)
  return { root, read, put, candidate, selection: { album, candidateVersion: 'v002', approvedOn: '2026-09-02', sha256, replacesSha256: prior } }
}

it('installs the exact selected PNG, carries forward other entries and can be retried', () => {
  const { root, read, selection } = fixture()
  expect(installFarmWorkSplash(root, selection, { dryRun: true }).status).toBe('ready')
  expect(JSON.parse(read('active-study.json').toString()).activeVersion).toBe('v001')
  expect(installFarmWorkSplash(root, selection).status).toBe('installed')
  expect(JSON.parse(read('active-study.json').toString()).activeVersion).toBe('v002')
  expect(digest(read(`v002/${filename}`))).toBe(selection.sha256)
  const { assets } = JSON.parse(read('v002/manifest.json').toString())
  expect(assets[0].approval.imageSha256).toBe(selection.sha256)
  expect(assets[1].image).toBe('../v001/other.png')
  expect(installFarmWorkSplash(root, selection).status).toBe('already-installed')
})

it('rejects private locations and wrong digests before activating any version', () => {
  const { root, read, selection } = fixture()
  expect(() => installFarmWorkSplash(root, { ...selection, album: album.replace('test-wearer', 'owner-private') })).toThrow('standard Farm')
  expect(() => installFarmWorkSplash(root, { ...selection, sha256: 'd'.repeat(64) })).toThrow('approved digest')
  expect(() => installFarmWorkSplash(root, { ...selection, replacesSha256: 'e'.repeat(64) })).toThrow('changed since review')
  expect(JSON.parse(read('active-study.json').toString()).activeVersion).toBe('v001')
})

it('adds a first Kimono Confession and locks its exact, installed normal image', async () => {
  const { root, read, put, candidate, selection } = fixture()
  const sceneId = 'kimono-confession'
  const actor = { id: 'test-wearer', key: 'test-wearer', name: 'Test Wearer' }
  const { candidateVersion, sha256, approvedOn } = selection
  const folder = `${sceneId}/${candidateVersion}/candidate`
  put(`${folder}/${sceneId}.png`, candidate)
  put(`${folder}/study.json`, { actorId: actor.id, sceneId, outfit: 'kimono', expression: 'loving', revision: candidateVersion,
    candidate: { path: `${album}/${folder}/${sceneId}.png`, sha256, width: 1672, height: 941 } })
  mkdirSync(join(root, 'uma-farm/work/kimono'), { recursive: true })
  writeFileSync(join(root, 'uma-farm/work/kimono/style-reference.json'), '{}')
  const approval = { album, candidateVersion, sha256, approvedOn }
  expect(installKimonoConfession(root, approval, actor, { dryRun: true }).status).toBe('ready')
  const result = installKimonoConfession(root, approval, actor)
  expect(result.status).toBe('installed')
  const { assets } = JSON.parse(read('v002/manifest.json').toString())
  expect(assets).toHaveLength(3)
  expect(assets[2]).toMatchObject({ id: 'test-wearer-kimono-confession', scene: sceneId, expression: 'loving' })
  await lockKimonoConfessionComposition(root, { actorId: actor.id, approvedOn, sourceStudy: result.sourceStudy, image: result.image })
  expect((await farmKimonoConfessionSplash(root)).compositionReference.sha256).toBe(sha256)
  expect(installKimonoConfession(root, approval, actor).status).toBe('already-installed')
  put('v002/kimono-confession.png', Buffer.alloc(20))
  await expect(farmKimonoConfessionSplash(root)).rejects.toThrow('PNG or SHA-256 changed')
})

it('uses a matched working Loving reference and requests a refit if BASE07 changes', async () => {
  const { root, candidate } = fixture()
  const actor = 'uma-farm/roster/franchise-cast/test-wearer'
  const folder = `${actor}/dialogue-portraits/kimono-loving`
  const portrait = { path: `${folder}/v001/kimono-loving.png`, sha256: digest(candidate), width: 1672, height: 941 }
  const sourceBaseSha256 = 'b'.repeat(64)
  mkdirSync(join(root, folder, 'v001'), { recursive: true })
  writeFileSync(join(root, portrait.path), candidate)
  writeFileSync(join(root, folder, 'active-study.json'), JSON.stringify({
    schemaVersion: 1, actorId: 'test-wearer', outfit: 'kimono', expression: 'loving', status: 'working', sourceBaseSha256, portrait,
  }))
  const matched = await kimonoLovingReference(root, actor, 'test-wearer', sourceBaseSha256)
  expect(matched).toMatchObject({ status: 'working', portrait: { sha256: portrait.sha256 } })
  const stale = await kimonoLovingReference(root, actor, 'test-wearer', 'c'.repeat(64))
  expect(stale).toMatchObject({ status: 'Refit Loving on the current BASE07' })
  expect(stale.portrait).toBeUndefined()
})
