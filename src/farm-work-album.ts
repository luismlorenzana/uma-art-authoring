import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { pngSize } from './lib.js'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { digest, hash, normalSourceFile, row } from './private-art.js'

const version = /^v\d{3,}$/
const actorAlbum = /^uma-farm\/roster\/(?:characters\/[\w-]+|franchise-cast\/[\w-]+|enemies\/(?:lieutenants\/)?cast\/tier-[1-5]\/[\w-]+\/[\w-]+)\/splash-art$/

type Selection = { album: string; candidateVersion: string; sha256: string; replacesSha256?: string; approvedOn: string }
type KimonoActor = { id: string; key: string; name: string }
type Scene = { id: 'farm-work-cooldown' } | { id: 'kimono-confession'; actor: KimonoActor }

function installFarmSplash(content: string, selection: Selection, sceneInfo: Scene, { dryRun = false } = {}) {
  const scene = sceneInfo.id
  const filename = `${scene}.png`
  const { album, candidateVersion, sha256, replacesSha256, approvedOn } = selection
  assert(actorAlbum.test(album) && !ownerPrivatePath(album), 'Expected a standard Farm character splash album.')
  assert(version.test(candidateVersion) && hash(sha256) && (replacesSha256 === undefined || hash(replacesSha256)) && sha256 !== replacesSha256 &&
    /^\d{4}-\d{2}-\d{2}$/.test(approvedOn), 'Expected a candidate version, exact digests and an approval date.')

  const root = realpathSync(content)
  const albumDir = join(root, album)
  assert(realpathSync(albumDir) === albumDir && lstatSync(albumDir).isDirectory(), 'Expected a normal album directory.')
  const file = (name: string) => {
    const actual = normalSourceFile(root, name)
    assert(actual === join(root, name), 'Expected an ordinary standard album file.')
    return actual
  }
  const readJson = (text: string) => row(JSON.parse(text.replace(/^\uFEFF/, '')))
  const writeJson = (target: string, data: unknown) => writeFileSync(target, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
  const candidateDir = `${album}/${scene}/${candidateVersion}/candidate`
  const candidate = readFileSync(file(`${candidateDir}/${filename}`))
  const size = pngSize(candidate)
  assert(size && digest(candidate) === sha256, 'Candidate PNG does not match the approved digest.')
  const sourceStudy = `${candidateDir}/study.json`
  const sourceStudyFile = file(sourceStudy)
  if (sceneInfo.id === 'kimono-confession') {
    const study = readJson(readFileSync(sourceStudyFile, 'utf8'))
    assert(study.actorId === sceneInfo.actor.id && study.sceneId === scene && study.outfit === 'kimono' &&
      study.expression === 'loving' && study.revision === candidateVersion && row(study.candidate).sha256 === sha256,
    'The standard Kimono Confession study does not match the reviewed PNG.')
  }

  const pointer = file(`${album}/active-study.json`)
  const before = readFileSync(pointer, 'utf8')
  const active = readJson(before)
  assert(typeof active.activeVersion === 'string' && version.test(active.activeVersion), 'Invalid active album version.')
  const currentDir = `${album}/${active.activeVersion}`
  const manifest = readJson(readFileSync(file(`${currentDir}/manifest.json`), 'utf8'))
  assert(Array.isArray(manifest.assets), 'Missing standard splash album entries.')
  const assets = manifest.assets.map(row)
  const matches = assets.filter(entry => entry.scene === scene || entry.sceneId === scene ||
    (typeof entry.id === 'string' && entry.id.endsWith(`-${scene}`)))
  assert(matches.length <= 1 && (matches.length === 1 || (sceneInfo.id === 'kimono-confession' && replacesSha256 === undefined)),
    'Expected a unique current splash or an empty Kimono Confession slot.')
  const previous = matches[0]
  if (previous) {
    assert(typeof previous.image === 'string', 'Missing the current splash path.')
    const priorPath = posix.normalize(`${currentDir}/${previous.image}`)
    const previousApproval = row(previous.approval)
    assert(previousApproval.status === 'approved' && (previousApproval.imageSha256 ?? previousApproval.sha256) === previous.sha256 &&
      digest(readFileSync(file(priorPath))) === previous.sha256, 'The current album image does not match its approved digest.')
    if (previous.sha256 === sha256) return { status: 'already-installed', version: active.activeVersion, sha256,
      image: { path: priorPath, ...size, sha256 }, sourceStudy }
    assert(previous.sha256 === replacesSha256, 'The active album splash changed since review.')
  }

  const numbers = readdirSync(albumDir, { withFileTypes: true }).filter(entry => entry.isDirectory() && version.test(entry.name))
    .map(entry => Number(entry.name.slice(1)))
  const nextVersion = `v${String(Math.max(...numbers) + 1).padStart(3, '0')}`
  const nextDir = `${album}/${nextVersion}`
  const image = { path: `${nextDir}/${filename}`, ...size, sha256 }
  if (dryRun) return { status: 'ready', version: nextVersion, sha256, image, sourceStudy }

  const relocate = (value: unknown) => {
    if (typeof value !== 'string' || !value || value.startsWith('uma-farm/') || posix.isAbsolute(value) || /^[a-z]+:/i.test(value)) return value
    return posix.relative(nextDir, posix.join(currentDir, value))
  }
  const carry = (entry: Record<string, unknown>) => {
    const updated = { ...entry }
    for (const key of ['image', 'prompt', 'record', 'generation', 'approvalRecord']) {
      if (typeof updated[key] === 'string') updated[key] = relocate(updated[key])
    }
    return updated
  }
  const added = sceneInfo.id === 'kimono-confession' && {
    id: `${sceneInfo.actor.key}-${scene}`, character: sceneInfo.actor.name, characterKey: sceneInfo.actor.key,
    scene, outfit: 'kimono', title: 'Kimono Confession', expression: 'loving', expressionLabel: 'Loving',
    order: 1 + Math.max(0, ...assets.map(entry => typeof entry.order === 'number' ? entry.order : 0)),
  }
  const replacement: Record<string, unknown> = { ...(previous ?? added), image: filename, ...size, sha256, bytes: candidate.length,
    sourceStudy, record: posix.relative(nextDir, sourceStudy),
    approval: { status: 'approved', by: 'owner', on: approvedOn, imageSha256: sha256, basis: 'Owner approved the exact candidate.' } }
  delete replacement.prompt
  delete replacement.generation
  delete replacement.approvalRecord
  if ('approvedOn' in replacement) replacement.approvedOn = approvedOn
  const nextAssets = assets.map(entry => entry === previous ? replacement : carry(entry))
  if (!previous) nextAssets.push(replacement)
  const nextManifest = { ...manifest, assets: nextAssets,
    ...(Array.isArray(manifest.previousAssets) && { previousAssets: manifest.previousAssets.map(entry => carry(row(entry))) }),
    ...(typeof manifest.version === 'string' && version.test(manifest.version) && { version: nextVersion }),
    ...(typeof manifest.revision === 'string' && version.test(manifest.revision) && { revision: nextVersion }) }

  const lock = join(albumDir, '.splash-selection.lock')
  writeFileSync(lock, '', { flag: 'wx' })
  const temporaryPointer = join(albumDir, `.active-study-${randomUUID()}.tmp`)
  try {
    assert(readFileSync(pointer, 'utf8') === before, 'The album selection changed during installation.')
    mkdirSync(join(root, nextDir))
    const target = join(root, nextDir, filename)
    writeFileSync(target, candidate, { flag: 'wx' })
    assert(digest(readFileSync(target)) === sha256, 'The installed image did not match the approved digest.')
    writeJson(join(root, nextDir, 'manifest.json'), nextManifest)
    writeJson(temporaryPointer, { ...active, activeVersion: nextVersion, ownerApproved: true })
    assert(readFileSync(pointer, 'utf8') === before, 'The album selection changed during installation.')
    renameSync(temporaryPointer, pointer)
  } finally {
    unlinkSync(lock)
  }
  return { status: 'installed', version: nextVersion, sha256, image, sourceStudy }
}

export function installFarmWorkSplash(content: string, selection: Selection & { replacesSha256: string }, options = {}) {
  return installFarmSplash(content, selection, { id: 'farm-work-cooldown' }, options)
}

export function installKimonoConfession(content: string, selection: Selection, actor: KimonoActor, options = {}) {
  return installFarmSplash(content, selection, { id: 'kimono-confession', actor }, options)
}
