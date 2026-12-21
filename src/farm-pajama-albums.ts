import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, relative, sep } from 'node:path'
import { farmPajamaOutfit, farmPajamaScene } from './farm-base-art.mjs'
import { approvedFarmPajamaPair } from './farm-pajama-style.js'
import { pngSize } from './lib.js'
import { contentDestination, digest, hash, jsonFile, list, normalSourceFile, row } from './private-art.js'
import { albumIndexPath, normalizeAlbumIndex, isSafeAlbumFolder, safeAlbumId, type FranchiseBoardMember, type RankerAlbumIndex } from './ranker-album-data.js'

const version = /^v\d{3,}$/
const baseName = farmPajamaOutfit + '.png'
const splashName = farmPajamaScene + '.png'
const farmRoster = 'uma-farm/roster'
const rows = (value: unknown) => list(value).map(row)
type AlbumState = { file: string; before: string; data: Record<string, unknown> }
type ApprovedImage = {
  file: string; study: string; approval: string; version: string; approvedOn: string;
  sha256: string; pin: Record<string, unknown>
}
type ApprovedSelection = { base: ApprovedImage; splash?: ApprovedImage }

function readState(root: string, file: string): AlbumState {
  const actual = normalSourceFile(root, file)
  assert.equal(actual, join(root, file), 'Expected a standard local album file.')
  const before = readFileSync(actual, 'utf8')
  return { file: actual, before, data: row(JSON.parse(before.replace(/^\uFEFF/, ''))) }
}

function writeJson(file: string, value: unknown) {
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
}

function replaceJson(file: string, value: unknown) {
  const temp = join(dirname(file), '.pajama-selection-' + randomUUID() + '.tmp')
  writeJson(temp, value)
  renameSync(temp, file)
}

function expectUnchanged(state: AlbumState | undefined, file: string) {
  assert(state ? readFileSync(file, 'utf8') === state.before : !existsSync(file), 'An album selection changed while installing pajamas.')
}

function verifiedPng(file: string, sha256: string, pin: Record<string, unknown>) {
  const bytes = readFileSync(file)
  const size = pngSize(bytes)
  assert(size && size.width === pin.width && size.height === pin.height && digest(bytes) === sha256,
    'The selected pajama PNG differs from its exact approval.')
  return { bytes, ...size, sha256 }
}

function carrySplash(entry: Record<string, unknown>, from: string, to: string) {
  const relocate = (value: unknown) => typeof value !== 'string' || !value || value.startsWith('uma-farm/') ||
    posix.isAbsolute(value) || /^[a-z]+:/i.test(value) ? value : posix.relative(to, posix.join(from, value))
  const next = { ...entry }
  for (const key of ['image', 'prompt', 'record', 'generation', 'approvalRecord', 'sourceStudy'])
    if (typeof next[key] === 'string') next[key] = relocate(next[key])
  if (entry.approval && typeof row(entry.approval).record === 'string') {
    const approval = row(entry.approval)
    next.approval = { ...approval, record: relocate(approval.record) }
  }
  return next
}

function albumFor(member: FranchiseBoardMember) {
  assert(safeAlbumId(member.identity) && safeAlbumId(member.key) && isSafeAlbumFolder(member.folder, member.album), 'Invalid Farm album placement.')
  return farmRoster + '/' + member.folder
}

function legacySelection(root: string, member: FranchiseBoardMember): ApprovedSelection | undefined {
  const actor = albumFor(member), { identity } = member
  if (!existsSync(join(root, actor, 'pajama-studies', 'active-study.json'))) return
  const pair = approvedFarmPajamaPair(root, join(root, actor), identity)
  assert(pair, `The selected pajama study for ${identity} needs matching owner approval of both PNGs.`)
  assert.equal(row(list(pair.splash.inputs)[0]).sha256, pair.baseSha256, 'The splash is paired to a different standing base.')
  const shared = { study: pair.study, approval: pair.approval, version: pair.version, approvedOn: pair.approvedOn }
  return {
    base: { ...shared, file: pair.baseFile, sha256: pair.baseSha256, pin: pair.base },
    splash: { ...shared, file: pair.splashFile, sha256: pair.splashSha256, pin: pair.splash },
  }
}

function installActor(root: string, member: FranchiseBoardMember, selected: ApprovedSelection, dryRun: boolean) {
  const { identity, key, name } = member
  const actor = albumFor(member)
  const base = verifiedPng(selected.base.file, selected.base.sha256, selected.base.pin)
  const splash = selected.splash && verifiedPng(selected.splash.file, selected.splash.sha256, selected.splash.pin)
  const basePointer = readState(root, actor + '/active-study.json')
  const baseVersion = basePointer.data.activeVersion
  assert(typeof baseVersion === 'string' && version.test(baseVersion) && basePointer.data.ownerApproved === true,
    'Select the approved Farm wardrobe before installing the pajamas.')
  const baseDir = actor + '/' + baseVersion
  const baseManifest = readState(root, baseDir + '/manifest.json')
  const baseAssets = rows(baseManifest.data.fullBodyAssets)
  const splashHome = actor + '/splash-art', splashPointerPath = join(root, splashHome, 'active-study.json')
  const splashPointer = existsSync(splashPointerPath) ? readState(root, relative(root, splashPointerPath)) : undefined
  const splashPath = contentDestination(root, join(root, splashHome))
  assert.equal(splashPath, join(root, splashHome))
  const versions = existsSync(splashPath) ? readdirSync(splashPath, { withFileTypes: true })
    .filter(e => e.isDirectory() && version.test(e.name)).map(e => Number(e.name.slice(1))) : []
  const splashVersion = splashPointer?.data.activeVersion ??
    (versions.length ? `v${String(Math.max(...versions)).padStart(3, '0')}` : undefined)
  assert(splashVersion === undefined || (typeof splashVersion === 'string' && version.test(splashVersion)))
  const splashDir = splashVersion ? splashHome + '/' + splashVersion : undefined
  const splashManifest = splashDir ? readState(root, splashDir + '/manifest.json') : undefined
  const splashAssets = splashManifest ? rows(splashManifest.data.assets) : []
  const baseId = key + '-' + farmPajamaOutfit, splashId = key + '-' + farmPajamaScene
  const existing = (entries: Record<string, unknown>[], matches: (entry: Record<string, unknown>) => boolean,
    id: string, sha256: string, dir: string | undefined) => {
    const found = entries.filter(entry => matches(entry) || entry.id === id)
    if (!found.length) return false
    assert(found.length === 1 && found[0]!.id === id && found[0]!.sha256 === sha256 && typeof found[0]!.image === 'string' && dir,
      'The normal album already has a different pajama selection.')
    const asset = found[0]!, approval = row(asset.approval)
    assert(approval.status === 'approved' && approval.by === 'owner' && approval.imageSha256 === sha256)
    verifiedPng(normalSourceFile(root, posix.join(dir, String(asset.image))), sha256, asset)
    return true
  }
  const hasBase = existing(baseAssets, entry => entry.outfit === farmPajamaOutfit, baseId, base.sha256, baseDir)
  const hasSplash = !splash || existing(splashAssets, entry => entry.scene === farmPajamaScene, splashId, splash.sha256, splashDir)
  if (hasBase && hasSplash) return 'installed'
  if (dryRun) return 'ready'

  const reference = (file: string) => relative(root, file).split(sep).join('/')
  const provenance = (asset: ApprovedImage, albumDir: string) => {
    const approvalRecord = posix.relative(albumDir, reference(asset.approval))
    return {
      ownerApproved: true, approvedOn: asset.approvedOn, sourceVersion: asset.version,
      sourceStudy: posix.relative(albumDir, reference(asset.study)), approvalRecord,
      approval: { status: 'approved', by: 'owner', on: asset.approvedOn, sha256: asset.sha256,
        imageSha256: asset.sha256, record: approvalRecord },
    }
  }
  const character = { character: name, characterKey: key, unitId: identity }
  const lock = contentDestination(root, join(root, actor, '.pajama-album-selection.lock'))
  writeFileSync(lock, '', { flag: 'wx' })
  try {
    expectUnchanged(basePointer, basePointer.file)
    expectUnchanged(baseManifest, baseManifest.file)
    expectUnchanged(splashPointer, splashPointerPath)
    if (splashManifest) expectUnchanged(splashManifest, splashManifest.file)
    if (!hasBase) {
      const image = 'full-body/' + baseName
      const file = contentDestination(root, join(root, baseDir, image))
      assert.equal(file, join(root, baseDir, image))
      mkdirSync(dirname(file), { recursive: true })
      if (!existsSync(file)) writeFileSync(file, base.bytes, { flag: 'wx' })
      verifiedPng(file, base.sha256, selected.base.pin)
      const asset = {
        ...character, id: baseId, outfit: farmPajamaOutfit, title: 'Pajamas', image,
        width: base.width, height: base.height, bytes: base.bytes.length, sha256: base.sha256,
        ...provenance(selected.base, baseDir),
        sourceImage: posix.relative(baseDir, reference(selected.base.file)), pajamaStyle: { variantId: 'VAR' },
      }
      expectUnchanged(basePointer, basePointer.file)
      expectUnchanged(baseManifest, baseManifest.file)
      replaceJson(baseManifest.file, { ...baseManifest.data, fullBodyAssets: [...baseAssets, asset] })
    }
    if (splash && selected.splash && !hasSplash) {
      const nextVersion = `v${String(1 + Math.max(0, ...versions)).padStart(3, '0')}`
      const nextDir = splashHome + '/' + nextVersion
      const previous = splashManifest?.data ?? { schemaVersion: 1, section: 'splash-art', characterNames: { [key]: name } }
      const carry = (asset: Record<string, unknown>) => carrySplash(asset, splashDir!, nextDir)
      const asset = {
        ...character, actorId: identity, id: splashId, kind: 'splash', outfit: farmPajamaOutfit, scene: farmPajamaScene,
        title: 'Pajamas · Bedroom Recline', expression: 'loving', variantId: 'VAR', image: splashName,
        width: splash.width, height: splash.height, bytes: splash.bytes.length, sha256: splash.sha256,
        sourceBaseSha256: base.sha256, sourceBaseId: baseId, wardrobeSource: 'character-album',
        ...provenance(selected.splash, nextDir),
      }
      mkdirSync(splashPath, { recursive: true })
      const temp = mkdtempSync(join(splashPath, '.pajama-album-'))
      const png = join(temp, splashName)
      writeFileSync(png, splash.bytes, { flag: 'wx' })
      verifiedPng(png, splash.sha256, selected.splash.pin)
      writeJson(join(temp, 'manifest.json'), { ...previous,
        assets: [...splashAssets.map(carry), asset],
        ...(Array.isArray(previous.previousAssets) ? { previousAssets: rows(previous.previousAssets).map(carry) } : {}),
        ...(typeof previous.version === 'string' ? { version: nextVersion } : {}),
      })
      expectUnchanged(splashPointer, splashPointerPath)
      if (splashManifest) expectUnchanged(splashManifest, splashManifest.file)
      renameSync(temp, join(root, nextDir))
      expectUnchanged(splashPointer, splashPointerPath)
      replaceJson(splashPointerPath, { schemaVersion: 1, ...splashPointer?.data, activeVersion: nextVersion, ownerApproved: true })
    }
  } finally {
    unlinkSync(lock)
  }
  return 'migrated'
}

/** Select individually approved standard Base Art and Splash Art candidates. */
export function installFarmPajamaStudies(content: string, member: FranchiseBoardMember,
  revisions: { base: string; splash?: string }, { dryRun = true } = {}) {
  const root = realpathSync(content), album = albumFor(member)
  const candidate = (kind: 'base' | 'splash', revision: string) => {
    assert(version.test(revision), 'Expected a versioned Farm pajama candidate.')
    const base = kind === 'base', filename = base ? baseName : splashName
    const folder = `${album}/${base ? 'base-art/' + farmPajamaOutfit : 'splash-art/' + farmPajamaScene}/${revision}/candidate`
    const { file: study, data } = readState(root, folder + '/study.json')
    const { file: approval, data: verdict } = readState(root, folder + '/approval.json')
    const pin = row(data.candidate), sha256 = pin.sha256
    assert(data.kind === (base ? 'farm-outfit-base-study' : 'farm-splash-study') && data.actorId === member.identity &&
      data.outfit === farmPajamaOutfit && data.variantId === 'VAR' && data.revision === revision && data.status === 'approved' &&
      (base || data.sceneId === farmPajamaScene) && pin.status === 'approved' &&
      pin.id === member.key + '-' + (base ? farmPajamaOutfit : farmPajamaScene) && pin.file === filename && hash(sha256),
    'The standard study does not match the requested approved image.')
    assert(verdict.schemaVersion === 1 && verdict.scope === kind && verdict.actorId === member.identity &&
      verdict.outfit === farmPajamaOutfit && verdict.revision === revision && verdict.status === 'approved' &&
      verdict.by === 'owner' && verdict.imageSha256 === sha256 && typeof verdict.on === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(verdict.on), 'Expected a dated owner approval of the exact candidate.')
    const file = normalSourceFile(root, folder + '/' + filename)
    assert.equal(file, join(root, folder, filename))
    return { file, study, approval, version: revision, approvedOn: verdict.on, sha256, pin, data }
  }
  const base = candidate('base', revisions.base)
  const splash = revisions.splash ? candidate('splash', revisions.splash) : undefined
  if (splash) {
    assert.equal(splash.data.sourceBaseId, base.pin.id, 'The splash names a different standing asset.')
    assert.equal(splash.data.sourceBaseSha256, base.sha256, 'The splash was rendered from a different standing image.')
    const first = row(list(splash.data.referenceInputs)[0])
    if (first.sha256 !== base.sha256) {
      const edit = row(splash.data.editSource)
      assert(typeof edit.revision === 'string' && version.test(edit.revision) && edit.revision !== splash.version)
      assert(hash(edit.sha256) && first.sha256 === edit.sha256)
      const folder = `${album}/splash-art/${farmPajamaScene}/${edit.revision}/candidate`
      const prior = readState(root, folder + '/study.json').data
      assert(prior.actorId === member.identity && prior.revision === edit.revision && prior.sourceBaseId === base.pin.id &&
        prior.sourceBaseSha256 === base.sha256 && row(prior.candidate).sha256 === edit.sha256,
      'The edited splash is not linked to the selected standing image.')
      verifiedPng(normalSourceFile(root, folder + '/' + splashName), edit.sha256, row(prior.candidate))
    }
  }
  return installActor(root, member, { base, splash }, dryRun)
}

/** Register the selected legacy VAR pairs in the two standard album manifests. */
export function installApprovedFarmPajamas(content: string, { dryRun = true } = {}) {
  const root = realpathSync(content)
  const index = normalizeAlbumIndex(jsonFile(normalSourceFile(root, albumIndexPath(join(root, farmRoster))))) as RankerAlbumIndex
  assert(index.kind === 'ranker-albums' && index.schemaVersion === 1 && index.franchiseBoards, 'Install the Farm Ranker album index first.')
  const members = new Map(index.franchiseBoards.flatMap(board => board.members).map(member => [member.identity, member]))
  const counts = { ready: 0, installed: 0, migrated: 0 }
  for (const member of members.values()) {
    if (member.album === 'lieutenants' && !isSafeAlbumFolder(member.folder, member.album)) continue
    const selected = legacySelection(root, member)
    if (selected) counts[installActor(root, member, selected, dryRun)]++
  }
  return counts
}
