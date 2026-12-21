import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { installKimonoBase } from './farm-kimono-base-album.js'
import { kimonoLovingReference } from './farm-kimono-confession.js'
import { digest } from './private-art.js'

const actorFolder = 'uma-farm/roster/franchise-cast/test-wearer'
const actorId = 'test-wearer'
const candidateVersion = 'v001'

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'kimono-base-test-'))
  const write = (rel: string, value: Buffer | object) => {
    const dst = join(root, rel)
    mkdirSync(dirname(dst), { recursive: true })
    writeFileSync(dst, Buffer.isBuffer(value) ? value : JSON.stringify(value))
  }
  const read = (rel: string) => JSON.parse(readFileSync(join(root, rel), 'utf8'))
  const png = (path: string, marker: number) => {
    const bytes = Buffer.alloc(33, marker)
    Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(bytes)
    bytes.writeUInt32BE(1024, 16)
    bytes.writeUInt32BE(1536, 20)
    write(path, bytes)
    return { path, width: 1024, height: 1536, sha256: digest(bytes) }
  }
  const version = `${actorFolder}/v002`, previous = png(`${version}/full-body/old-kimono.png`, 1)
  const spring = png(`${version}/full-body/spring.png`, 2)
  const pattern = png('uma-farm/roster/outfit-reviews/kimono/v001/candidate/kimono.png', 3)
  const folder = `${actorFolder}/base-art/kimono/${candidateVersion}/candidate`
  const candidate = png(`${folder}/kimono.png`, 4)
  const portrait = png(`${folder}/references/kimono-loving.png`, 5)
  const neutral = { id: 'test-wearer-spring', outfit: 'spring', image: 'full-body/spring.png', sha256: spring.sha256 }
  write(`${actorFolder}/active-study.json`, { activeVersion: 'v002', ownerApproved: true })
  write(`${version}/manifest.json`, { fullBodyAssets: [neutral,
    { id: 'test-wearer-kimono', outfit: 'kimono', image: 'full-body/old-kimono.png', sha256: previous.sha256,
      approval: { status: 'approved', by: 'owner', sha256: previous.sha256 } }] })
  write(`${folder}/study.json`, { schemaVersion: 1, actorId, outfit: 'kimono', baseArtSlot: 'BASE07', revision: candidateVersion,
    candidate, referenceInputs: [spring, pattern], workingLoving: { sourceBaseSha256: candidate.sha256, portrait } })
  mkdirSync(join(root, actorFolder, 'dialogue-portraits'))
  const selection = { actorFolder, actorId, candidateVersion, sha256: candidate.sha256, replacesSha256: previous.sha256, approvedOn: '2026-09-02' }
  return { root, read, version, selection, portrait, neutral }
}

it('selects an exact replacement kimono and matching working Loving without changing the other outfit', async () => {
  const { root, read, version, selection, portrait, neutral } = fixture()
  expect(installKimonoBase(root, selection, { dryRun: true }).status).toBe('ready')
  expect(read(`${version}/manifest.json`).fullBodyAssets[1].sha256).toBe(selection.replacesSha256)
  const activated = installKimonoBase(root, selection)
  expect(activated.status).toBe('installed')
  const updated = read(`${version}/manifest.json`)
  expect(updated.fullBodyAssets[0]).toEqual(neutral)
  expect(updated.fullBodyAssets[1]).toMatchObject({ id: 'test-wearer-kimono', approval: { imageSha256: selection.sha256 } })
  expect(updated.retiredFullBodyAssets[0].sha256).toBe(selection.replacesSha256)
  expect(digest(readFileSync(join(root, activated.image.path)))).toBe(selection.sha256)
  expect((await kimonoLovingReference(root, actorFolder, actorId, selection.sha256)).portrait?.sha256).toBe(portrait.sha256)
  expect(installKimonoBase(root, selection).status).toBe('already-installed')
  expect(read(`${version}/manifest.json`).retiredFullBodyAssets).toHaveLength(1)
})

it('rejects a wrong original or candidate digest without changing any selection', () => {
  const { root, read, version, selection } = fixture()
  expect(() => installKimonoBase(root, { ...selection, replacesSha256: 'f'.repeat(64) })).toThrow('selection changed')
  expect(() => installKimonoBase(root, { ...selection, sha256: 'e'.repeat(64) })).toThrow('reviewed PNG')
  expect(read(`${version}/manifest.json`).fullBodyAssets[1].sha256).toBe(selection.replacesSha256)
})
