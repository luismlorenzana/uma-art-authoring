import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { installApprovedFarmPajamas, installFarmPajamaStudies } from './farm-pajama-albums.js'
import { digest } from './private-art.js'

const roots: string[] = []
afterEach(() => roots.splice(0).forEach(root => rmSync(root, { recursive: true, force: true })))

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'farm-pajama-albums-'))
  roots.push(root)
  const roster = 'uma-farm/roster', folder = 'franchise-cast/rider-1', album = roster + '/' + folder
  const actor = { identity: 'rider-1', key: 'rider-one', name: 'Sample Rider', folder, album: 'franchise', tier: 'T2', spot: 1 }
  const lane = album + '/pajama-studies'
  const current = lane + '/v003/candidate'
  const old = album + '/splash-art/v001'
  const put = (file: string, data: unknown) => {
    const target = join(root, file)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, Buffer.isBuffer(data) ? data : JSON.stringify(data))
  }
  const get = (file: string) => JSON.parse(readFileSync(join(root, file), 'utf8'))
  const png = (width: number, height: number) => {
    const bytes = Buffer.from('89504e470d0a1a0a0000000d494844520000000000000000', 'hex')
    bytes.writeUInt32BE(width, 16)
    bytes.writeUInt32BE(height, 20)
    return bytes
  }
  const base = png(1024, 1536), splash = png(1672, 941)
  const baseSha256 = digest(base), splashSha256 = digest(splash)
  const approved = { schemaVersion: 1, actorId: actor.identity, status: 'approved', variantId: 'VAR', baseSha256, splashSha256 }
  put(roster + '/cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', franchiseBoards: [{ id: 'gen', members: [actor] }] })
  put(album + '/active-study.json', { activeVersion: 'v001', ownerApproved: true })
  const spring = { id: 'rider-one-spring', outfit: 'spring', image: 'full-body/spring.png', ownerApproved: true }
  put(album + '/v001/manifest.json', { fullBodyAssets: [spring] })
  put(album + '/splash-art/active-study.json', { activeVersion: 'v001', ownerApproved: true })
  put(old + '/manifest.json', { assets: [{ id: 'rider-one-tree', scene: 'farm-work-cooldown', image: 'tree.png',
    approval: { record: '../farm-work-cooldown/v002/candidate/approval.json' } }] })
  put(old + '/tree.png', png(1, 1))
  put(lane + '/active-study.json', { ...approved, activeVersion: 'v003' })
  const approval = { ...approved, version: 'v003', by: 'owner', on: '2026-01-01' }
  put(current + '/approval.json', approval)
  put(current + '/study.json', { kind: 'pajama-pair-study', status: 'approved', version: 'v003', variantId: 'VAR', subject: { id: actor.identity },
    base: { status: 'approved', file: 'pajamas.png', sha256: baseSha256, width: 1024, height: 1536 },
    splash: { status: 'approved', file: 'pajamas-bedroom-recline.png', sha256: splashSha256, width: 1672, height: 941,
      inputs: [{ sha256: baseSha256 }] },
  })
  put(current + '/pajamas.png', base)
  put(current + '/pajamas-bedroom-recline.png', splash)
  return { root, album, actor: { ...actor, album: 'franchise' as const }, current, approval, baseSha256, splashSha256, spring, put, get }
}

it('installs the approved standing plate and paired scene once in the standard album', () => {
  const f = fixture()
  const baseManifest = f.album + '/v001/manifest.json'
  expect(installApprovedFarmPajamas(f.root)).toEqual({ ready: 1, installed: 0, migrated: 0 })
  expect(f.get(baseManifest).fullBodyAssets).toEqual([f.spring])
  expect(installApprovedFarmPajamas(f.root, { dryRun: false })).toEqual({ ready: 0, installed: 0, migrated: 1 })
  const [spring, base] = f.get(baseManifest).fullBodyAssets
  expect(spring).toEqual(f.spring)
  expect(base).toMatchObject({ id: 'rider-one-pajamas', outfit: 'pajamas', image: 'full-body/pajamas.png', sha256: f.baseSha256 })
  expect(f.get(f.album + '/splash-art/active-study.json').activeVersion).toBe('v002')
  const folder = join(f.root, f.album, 'splash-art', 'v002')
  const [oldSplash, newSplash] = f.get(f.album + '/splash-art/v002/manifest.json').assets
  expect(resolve(folder, oldSplash.image)).toBe(join(f.root, f.album, 'splash-art', 'v001', 'tree.png'))
  expect(newSplash).toMatchObject({ id: 'rider-one-pajamas-bedroom-recline', outfit: 'pajamas', sourceBaseId: base.id,
    sourceBaseSha256: f.baseSha256, image: 'pajamas-bedroom-recline.png', sha256: f.splashSha256 })
  expect(digest(readFileSync(join(folder, newSplash.image)))).toBe(f.splashSha256)
  expect(f.get(f.current + '/approval.json')).toEqual(f.approval)
  expect(installApprovedFarmPajamas(f.root, { dryRun: false })).toEqual({ ready: 0, installed: 1, migrated: 0 })
})

it('does not register a scene that was rendered from a different standing image', () => {
  const f = fixture()
  const study = f.get(f.current + '/study.json')
  study.splash.inputs[0].sha256 = 'a'.repeat(64)
  f.put(f.current + '/study.json', study)
  expect(() => installApprovedFarmPajamas(f.root, { dryRun: false })).toThrow(/different standing base/)
  expect(f.get(f.album + '/v001/manifest.json').fullBodyAssets).toEqual([f.spring])
})

it.each([false, true])('supports separate base and splash approval, with an edited splash set to %s', (edited) => {
  const f = fixture()
  const outfit = 'pajamas', sceneId = 'pajamas-bedroom-recline', version = 'v001'
  const splashVersion = edited ? 'v002' : version
  const baseId = f.actor.key + '-pajamas'
  for (const kind of ['base', 'splash'] as const) {
    const isBase = kind === 'base', file = (isBase ? outfit : sceneId) + '.png'
    const revision = isBase ? version : splashVersion
    const lane = f.album + '/' + (isBase ? 'base-art/' + outfit : 'splash-art/' + sceneId)
    const dir = lane + '/' + revision + '/candidate'
    const prior = f.get(f.current + '/study.json')[kind]
    const sha256 = prior.sha256
    const bytes = readFileSync(join(f.root, f.current, file))
    f.put(dir + '/' + file, bytes)
    let editSource
    if (!isBase && edited) {
      const earlier = lane + '/v001/candidate'
      const earlierBytes = Buffer.concat([bytes, Buffer.from([1])])
      const earlierSha = digest(earlierBytes)
      f.put(earlier + '/' + file, earlierBytes)
      f.put(earlier + '/study.json', { actorId: f.actor.identity, revision: 'v001', sourceBaseId: baseId,
        sourceBaseSha256: f.baseSha256, candidate: { ...prior, sha256: earlierSha } })
      editSource = { revision: 'v001', sha256: earlierSha }
    }
    f.put(dir + '/study.json', {
      kind: isBase ? 'farm-outfit-base-study' : 'farm-splash-study', actorId: f.actor.identity, outfit, sceneId, revision,
      variantId: 'VAR', status: 'approved',
      candidate: { ...prior, id: isBase ? baseId : f.actor.key + '-' + sceneId },
      ...(!isBase ? { sourceBaseId: baseId, sourceBaseSha256: f.baseSha256,
        referenceInputs: [{ sha256: editSource?.sha256 ?? f.baseSha256 }], editSource } : {}),
    })
    f.put(dir + '/approval.json', { schemaVersion: 1, scope: kind, actorId: f.actor.identity, outfit, revision,
      status: 'approved', by: 'owner', on: isBase ? '2026-01-01' : '2026-01-02', imageSha256: sha256,
    })
  }
  expect(installFarmPajamaStudies(f.root, f.actor, { base: version }, { dryRun: false })).toBe('migrated')
  expect(f.get(f.album + '/splash-art/active-study.json').activeVersion).toBe('v001')
  expect(installFarmPajamaStudies(f.root, f.actor, { base: version, splash: splashVersion }, { dryRun: false })).toBe('migrated')
  const base = f.get(f.album + '/v001/manifest.json').fullBodyAssets[1]
  const splash = f.get(f.album + '/splash-art/v002/manifest.json').assets[1]
  expect(base.approvalRecord).toContain('base-art/pajamas/v001/candidate/approval.json')
  expect(resolve(f.root, f.album, 'splash-art', 'v002', splash.approvalRecord))
    .toBe(join(f.root, f.album, 'splash-art/pajamas-bedroom-recline', splashVersion, 'candidate/approval.json'))
  expect(splash.sourceBaseSha256).toBe(base.sha256)
  expect(base.approvedOn).toBe('2026-01-01')
  expect(splash.approvedOn).toBe('2026-01-02')
})
