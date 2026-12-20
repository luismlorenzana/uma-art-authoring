import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { outfitPngPin } from './farm-outfit-references.js'
import { pngSize } from './lib.js'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { digest, hash, identity, list, normalSourceFile, row } from './private-art.js'

const revision = /^v\d{3,}$/
const actorPath = /^uma-farm\/roster\/(?:characters\/[\w-]+|franchise-cast\/[\w-]+|enemies\/(?:lieutenants\/)?cast\/tier-[1-5]\/[\w-]+\/[\w-]+)$/

type BaseSelection = { actorFolder: string; actorId: string; candidateVersion: string; sha256: string; replacesSha256: string; approvedOn: string }

/** Select a reviewed BASE07 plate in the standard character wardrobe. */
export function installKimonoBase(content: string, selection: BaseSelection, { dryRun = false } = {}) {
  const { actorFolder, actorId, candidateVersion, sha256, replacesSha256, approvedOn } = selection
  assert(actorPath.test(actorFolder) && !ownerPrivatePath(actorFolder) && identity(actorId), 'Expected a standard Farm character album.')
  assert(revision.test(candidateVersion) && hash(sha256) && hash(replacesSha256) && sha256 !== replacesSha256 &&
    /^\d{4}-\d{2}-\d{2}$/.test(approvedOn), 'Expected a candidate version, two exact digests and the approval date.')
  const root = realpathSync(content)
  const file = (relative: string) => {
    const actual = normalSourceFile(root, relative)
    assert(actual === join(root, relative), 'Expected an ordinary standard album file.')
    return actual
  }
  const directory = (relative: string) => {
    const target = join(root, relative)
    assert(realpathSync(target) === target && lstatSync(target).isDirectory(), 'Expected an ordinary standard album directory.')
    return target
  }
  const parse = (text: string) => row(JSON.parse(text.replace(/^\uFEFF/, '')))
  const read = (relative: string) => readFileSync(file(relative), 'utf8')
  const save = (target: string, value: unknown) => writeFileSync(target, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
  const checkPng = (pin: ReturnType<typeof outfitPngPin>) => {
    const bytes = readFileSync(file(pin.path)), size = pngSize(bytes)
    assert(size?.width === pin.width && size.height === pin.height && digest(bytes) === pin.sha256, 'A pinned standard PNG changed.')
    return bytes
  }
  const candidateFolder = `${actorFolder}/base-art/kimono/${candidateVersion}/candidate`
  const studyPath = `${candidateFolder}/study.json`, study = parse(read(studyPath))
  const candidate = outfitPngPin(study.candidate)
  assert(study.schemaVersion === 1 && study.actorId === actorId && study.outfit === 'kimono' && study.baseArtSlot === 'BASE07' &&
    study.revision === candidateVersion && candidate.path === `${candidateFolder}/kimono.png` && candidate.sha256 === sha256,
  'The BASE07 study does not match the reviewed PNG.')
  const bytes = checkPng(candidate)
  const refs = list(study.referenceInputs).map(row)
  const identitySource = outfitPngPin(refs[0]), pattern = outfitPngPin(refs[1])
  checkPng(identitySource)
  checkPng(pattern)
  const fitted = row(study.workingLoving ?? {})
  const portrait = fitted.portrait === undefined ? undefined : outfitPngPin(fitted.portrait)
  if (portrait) {
    assert(fitted.sourceBaseSha256 === sha256 && portrait.path === `${candidateFolder}/references/kimono-loving.png`,
      'The fitted Loving portrait is not paired to this standing plate.')
    checkPng(portrait)
  }

  const pointerPath = `${actorFolder}/active-study.json`
  const pointer = read(pointerPath), active = parse(pointer)
  assert(active.ownerApproved === true && typeof active.activeVersion === 'string' && revision.test(active.activeVersion),
    'The current character wardrobe is not selected for the normal album.')
  const versionFolder = `${actorFolder}/${active.activeVersion}`
  const manifestPath = `${versionFolder}/manifest.json`, priorManifest = read(manifestPath), manifest = parse(priorManifest)
  const assets = list(manifest.fullBodyAssets).map(row), matches = assets.filter(entry => entry.outfit === 'kimono')
  const previous = matches[0]
  assert(matches.length === 1 && previous && typeof previous.image === 'string', 'Expected exactly one current BASE07 plate.')
  const approval = row(previous.approval ?? {})
  const currentImage = file(posix.normalize(`${versionFolder}/${previous.image}`))
  assert(approval.status === 'approved' && approval.by === 'owner' && (approval.imageSha256 ?? approval.sha256) === previous.sha256 &&
    digest(readFileSync(currentImage)) === previous.sha256, 'The current BASE07 plate does not match its approval.')
  const already = previous.sha256 === sha256
  assert(already || previous.sha256 === replacesSha256, 'The current BASE07 selection changed since review.')
  const image = already ? previous.image : `full-body/kimono-${sha256.slice(0, 16)}.png`
  const result = { status: already ? 'already-installed' : dryRun ? 'ready' : 'installed', version: active.activeVersion,
    image: { ...candidate, path: `${versionFolder}/${image}` }, ...(portrait ? { loving: portrait } : {}) }
  if (dryRun) return result

  const next: Record<string, unknown> = { ...previous, image, width: candidate.width, height: candidate.height, sha256, ownerApproved: true,
    operation: 'spring-anchored-kimono-donor-palette', sourceIdentity: identitySource, references: refs, designReferences: refs.slice(1),
    sourceReview: { path: studyPath, version: candidateVersion },
    kimonoStyle: { ...row(previous.kimonoStyle ?? {}), variantId: 'VAR01', patternSha256: pattern.sha256, identitySha256: identitySource.sha256 },
    approval: { ...approval, status: 'approved', by: 'owner', on: approvedOn, sha256, imageSha256: sha256,
      version: active.activeVersion, sourceReviewVersion: candidateVersion } }
  for (const key of ['prompt', 'promptSha256', 'approvalRecord']) delete next[key]

  const lock = join(directory(actorFolder), '.base07-selection.lock')
  writeFileSync(lock, '', { flag: 'wx' })
  const atomic = (target: string, value: unknown) => {
    const temporary = join(dirname(target), `.base07-${randomUUID()}.tmp`)
    save(temporary, value)
    renameSync(temporary, target)
  }
  try {
    assert(read(pointerPath) === pointer && read(manifestPath) === priorManifest, 'The wardrobe changed during installation.')
    if (!already) {
      const destination = join(directory(`${versionFolder}/full-body`), posix.basename(image))
      if (!existsSync(destination)) writeFileSync(destination, bytes, { flag: 'wx' })
      checkPng(result.image)
      atomic(file(manifestPath), { ...manifest, fullBodyAssets: assets.map(entry => entry === previous ? next : entry),
        retiredFullBodyAssets: [...list(manifest.retiredFullBodyAssets ?? []), previous] })
    }
    if (portrait) {
      const expressionFolder = `${actorFolder}/dialogue-portraits/kimono-loving`
      directory(`${actorFolder}/dialogue-portraits`)
      if (!existsSync(join(root, expressionFolder))) mkdirSync(join(root, expressionFolder))
      const workingPath = `${expressionFolder}/active-study.json`, target = join(directory(expressionFolder), 'active-study.json')
      const existing = existsSync(target) ? parse(read(workingPath)) : {}
      if (existing.sourceBaseSha256 !== sha256) atomic(target, { schemaVersion: 1, actorId, outfit: 'kimono', expression: 'loving',
        status: 'working', sourceBaseSha256: sha256, portrait })
    }
  } finally {
    unlinkSync(lock)
  }
  return result
}
