import { join, posix } from 'node:path'
import { farmPajamaOutfit, farmPajamaScene } from './farm-base-art.mjs'
import { inspectOutfitPng } from './farm-outfit-references.js'
import { hash, jsonFile, list, normalSourceFile, row } from './private-art.js'

const libraryPath = 'uma-farm/work/pajamas/style-library.json'
const imagePath = /^uma-farm\/work\/pajamas\/(?:[a-z0-9-]+\/)+[a-z0-9-]+\.png$/
const versionedStudy = /\/v\d{3,}\/candidate$/
export const farmPajamaReviewPath = '/character-art/uma-farm/outfit-reviews/pajamas'
export const farmPajamaMediaPath = '/_gallery/farm-pajamas/'

function pin(value: unknown) {
  const { path, sha256, width, height } = row(value)
  if (typeof path !== 'string' || !imagePath.test(path) || !hash(sha256) ||
      typeof width !== 'number' || !Number.isSafeInteger(width) || width < 1 ||
      typeof height !== 'number' || !Number.isSafeInteger(height) || height < 1) {
    throw new Error('Invalid Farm pajama image reference.')
  }
  return { path, sha256, width, height }
}

function loadFarmPajamaStyle(root: string) {
  const manifest = row(jsonFile(normalSourceFile(root, libraryPath)))
  const assignment = row(manifest.assignment)
  const styles = list(manifest.styles)
  if (manifest.schemaVersion !== 1 || manifest.kind !== 'pajama-variant-library' || manifest.outfit !== 'pajamas' ||
      manifest.status !== 'approved' || assignment.by !== 'shared' || assignment.variantId !== 'VAR' || styles.length !== 1) {
    throw new Error('Expected a single approved Farm pajama VAR.')
  }
  const style = row(styles[0])
  const base = pin(style.pattern)
  const baseApproval = row(style.approval)
  const splash = pin(style.splash)
  const { version, study, reviewer, approvalRecord } = row(style.splash)
  const dir = posix.dirname(splash.path)
  if (style.variantId !== 'VAR' || style.referenceStatus !== 'pinned' ||
      baseApproval.status !== 'approved' || baseApproval.by !== 'owner' || baseApproval.imageSha256 !== base.sha256 ||
      !dir.startsWith('uma-farm/work/pajamas/splash-trials/') || !versionedStudy.test(dir) ||
      typeof version !== 'string' || !/^v\d{3,}$/.test(version) || !dir.endsWith(`/${version}/candidate`) ||
      study !== dir + '/study.json' || reviewer !== dir + '/review.html' || approvalRecord !== dir + '/approval.json') {
    throw new Error('The Farm pajama VAR must pair an approved base with a versioned splash approval.')
  }
  const approval = row(jsonFile(normalSourceFile(root, approvalRecord)))
  const source = row(jsonFile(normalSourceFile(root, study)))
  const candidates = list(source.candidates)
  const candidate = row(candidates[0])
  if (approval.schemaVersion !== 1 || approval.status !== 'approved' || approval.by !== 'owner' ||
      approval.approvedAs !== 'shared-pajama-reference' || approval.variantId !== 'VAR' ||
      approval.splashVersion !== version || approval.baseSha256 !== base.sha256 || approval.imageSha256 !== splash.sha256 ||
      source.status !== 'approved' || source.version !== version || source.authoringVariantId !== 'VAR' ||
      row(source.subject).id !== approval.actorId || row(source.potentialBase).sha256 !== base.sha256 ||
      candidates.length !== 1 || candidate.status !== 'approved' || candidate.sha256 !== splash.sha256 ||
      candidate.file !== posix.basename(splash.path) || candidate.width !== splash.width || candidate.height !== splash.height) {
    throw new Error('The Farm pajama VAR approval no longer matches its exact base and splash.')
  }
  return { variantId: 'VAR', base, splash: { ...splash, version, study, reviewer, approvalRecord } } as const
}

export function farmPajamaReview(root: string) {
  try {
    loadFarmPajamaStyle(root)
    return farmPajamaReviewPath
  } catch { return undefined }
}

async function verifyPajamaImage(root: string, reference: ReturnType<typeof pin>) {
  const image = await inspectOutfitPng(normalSourceFile(root, reference.path), reference.path, reference.sha256)
  if (image.width !== reference.width || image.height !== reference.height) {
    throw new Error(`Farm pajama dimensions changed for ${reference.path}.`)
  }
  return image.file
}

export async function farmPajamaImage(root: string, kind: 'base' | 'splash') {
  try {
    return await verifyPajamaImage(root, loadFarmPajamaStyle(root)[kind])
  } catch { return null }
}

export async function verifyFarmPajamaStyle(root: string) {
  const style = loadFarmPajamaStyle(root)
  normalSourceFile(root, style.splash.reviewer)
  await Promise.all([style.base, style.splash].map(reference => verifyPajamaImage(root, reference)))
  return style
}

export function approvedFarmPajamaPair(root: string, album: string, actorId: string) {
  try {
    const lane = join(album, 'pajama-studies')
    const selection = row(jsonFile(normalSourceFile(root, join(lane, 'active-study.json'))))
    const { activeVersion, baseSha256, splashSha256 } = selection
    if (selection.schemaVersion !== 1 || selection.status !== 'approved' || selection.actorId !== actorId ||
        selection.variantId !== 'VAR' || typeof activeVersion !== 'string' || !/^v\d{3,}$/.test(activeVersion) ||
        !hash(baseSha256) || !hash(splashSha256)) return
    const folder = join(lane, activeVersion, 'candidate')
    const study = row(jsonFile(normalSourceFile(root, join(folder, 'study.json'))))
    const approval = row(jsonFile(normalSourceFile(root, join(folder, 'approval.json'))))
    if (study.kind !== 'pajama-pair-study' || study.version !== activeVersion || study.status !== 'approved' ||
        study.variantId !== 'VAR' || row(study.subject).id !== actorId ||
        approval.schemaVersion !== 1 || approval.actorId !== actorId || approval.version !== activeVersion ||
        approval.status !== 'approved' || approval.by !== 'owner' || approval.variantId !== 'VAR' ||
        approval.baseSha256 !== baseSha256 || approval.splashSha256 !== splashSha256) return
    const base = row(study.base), splash = row(study.splash)
    if (base.status !== 'approved' || splash.status !== 'approved' || base.sha256 !== baseSha256 ||
        splash.sha256 !== splashSha256 || base.file !== farmPajamaOutfit + '.png' || splash.file !== farmPajamaScene + '.png' ||
        typeof approval.on !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(approval.on)) return
    return {
      version: activeVersion, approvedOn: approval.on, baseSha256, splashSha256, base, splash,
      study: normalSourceFile(root, join(folder, 'study.json')),
      approval: normalSourceFile(root, join(folder, 'approval.json')),
      baseFile: normalSourceFile(root, join(folder, base.file)),
      splashFile: normalSourceFile(root, join(folder, splash.file)),
    }
  } catch { return undefined }
}
