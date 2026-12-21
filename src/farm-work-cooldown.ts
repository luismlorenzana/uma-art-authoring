import { posix } from 'node:path'
import { outfitPngPin, verifyOutfitPng } from './farm-outfit-references.js'
import { hash, identity, jsonFile, normalSourceFile, row } from './private-art.js'

const sceneId = 'farm-work-cooldown'
const outfit = 'farm-work'
const expression = 'tender'
const baseArtFile = 'farm-work.png'
const splashArtFile = `${sceneId}.png`
const lockPath = 'uma-farm/work/farm-work/cooldown-splash.json'

function checkedStudy(content: string, path: unknown) {
  if (typeof path !== 'string' || !/^uma-farm\/roster\/(?:[\w-]+\/)+study\.json$/.test(path)) {
    throw new Error('Invalid Farm Work Cooldown study path.')
  }
  return row(jsonFile(normalSourceFile(content, path)))
}

function samePng(left: Record<string, unknown>, right: ReturnType<typeof outfitPngPin>) {
  return left.sha256 === right.sha256 && left.width === right.width && left.height === right.height
}

export async function farmWorkCooldownSplash(content: string) {
  const lock = row(jsonFile(normalSourceFile(content, lockPath)))
  const { selectedOn, approvalRecord, headOrientation, gaze, framing, pose, lighting, tailPlacement, heatCues } = lock
  const sourceStudy = row(lock.sourceStudy)
  const { path, actorId, revision } = sourceStudy
  const composition = outfitPngPin(lock.compositionReference)
  const wardrobeAdjustments = row(lock.wardrobeAdjustments)
  const brief = [headOrientation, gaze, framing, pose, lighting, tailPlacement, heatCues,
    wardrobeAdjustments.identity, wardrobeAdjustments.shirt, wardrobeAdjustments.shorts, wardrobeAdjustments.swimLayer]
  if (lock.schemaVersion !== 1 || lock.status !== 'locked' || lock.sceneId !== sceneId ||
      lock.outfit !== outfit || lock.expression !== expression || lock.baseArtSlot !== 'BASE05' ||
      lock.wardrobeVariantId !== 'VAR02' || lock.splashArtFile !== splashArtFile || lock.baseArtFile !== baseArtFile ||
      typeof selectedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(selectedOn) ||
      !brief.every(value => typeof value === 'string' && value.trim()) ||
      !identity(actorId) || typeof revision !== 'string' || !/^v\d{3,}$/.test(revision) ||
      typeof path !== 'string' || !path.endsWith(`/splash-art/${sceneId}/${revision}/candidate/study.json`) ||
      typeof approvalRecord !== 'string' || approvalRecord !== path.replace(/study\.json$/, 'approval.json') ||
      posix.basename(composition.path) !== splashArtFile ||
      !/^v\d{3,}$/.test(posix.basename(posix.dirname(composition.path))) ||
      posix.dirname(posix.dirname(composition.path)) !== path.split('/').slice(0, -4).join('/')) {
    throw new Error('Invalid Farm Work Cooldown composition lock.')
  }

  const study = checkedStudy(content, path)
  const approval = row(jsonFile(normalSourceFile(content, approvalRecord)))
  if (approval.schemaVersion !== 1 || approval.status !== 'approved' || approval.by !== 'owner' ||
      approval.approvedAs !== 'composition-reference' || approval.actorId !== actorId || approval.sceneId !== sceneId ||
      approval.revision !== revision || approval.on !== selectedOn || approval.imageSha256 !== composition.sha256 ||
      approval.albumImage !== composition.path || study.actorId !== actorId || study.revision !== revision ||
      study.status !== 'approved' || study.outfit !== outfit || study.expression !== expression ||
      study.albumSceneId !== sceneId || study.albumImage !== composition.path ||
      !samePng(row(study.candidate), composition)) {
    throw new Error('The Farm Work Cooldown composition approval has changed.')
  }

  const temporaryBase = row(lock.temporaryBaseReference)
  const fitting = outfitPngPin(temporaryBase)
  const sourceBase = outfitPngPin(temporaryBase.sourceBase)
  const fittingStudy = checkedStudy(content, temporaryBase.study)
  const selection = row(fittingStudy.referenceSelection)
  const verification = row(fittingStudy.verification)
  const original = row(fittingStudy.baseIdentity)
  const approvedRefs = Array.isArray(study.references) ? study.references.map(row) : []
  if (posix.basename(fitting.path) !== baseArtFile || !fitting.path.startsWith(`${posix.dirname(posix.dirname(composition.path))}/${sceneId}/working-base/`) ||
      temporaryBase.study !== posix.join(posix.dirname(fitting.path), 'study.json') ||
      temporaryBase.review !== posix.join(posix.dirname(fitting.path), 'review.html') ||
      temporaryBase.actorId !== actorId || temporaryBase.revision !== fittingStudy.revision ||
      fittingStudy.actorId !== actorId || fittingStudy.sceneId !== sceneId || fittingStudy.outfit !== outfit ||
      verification.exactHeadPixels !== true || verification.headPixelChanges !== 0 ||
      selection.status !== 'selected' || selection.by !== 'owner' || selection.on !== selectedOn ||
      selection.sceneId !== sceneId || selection.sha256 !== fitting.sha256 || selection.compositionSha256 !== composition.sha256 ||
      approval.temporaryBaseImage !== fitting.path || approval.temporaryBaseSha256 !== fitting.sha256 ||
      !samePng(row(fittingStudy.candidate), fitting) || original.path !== sourceBase.path || !samePng(original, sourceBase) ||
      !approvedRefs.some(ref => ref.path === fitting.path && ref.sha256 === fitting.sha256)) {
    throw new Error('The selected Farm Work Cooldown fitting reference has changed.')
  }

  const actingReference = row(lock.tenderReference)
  const acting = outfitPngPin(actingReference)
  const actingStudy = checkedStudy(content, actingReference.study)
  const splashActing = row(study.expressionReference)
  if (actingReference.study !== posix.join(posix.dirname(acting.path), 'study.json') ||
      !hash(actingReference.neutralSha256) || row(actingStudy.neutral).sha256 !== actingReference.neutralSha256 ||
      actingStudy.actorId !== actorId || actingStudy.outfit !== outfit || actingStudy.expression !== expression ||
      !samePng(row(actingStudy.candidate), acting) || splashActing.path !== acting.path || splashActing.sha256 !== acting.sha256) {
    throw new Error('The selected Farm Work Cooldown Tender reference has changed.')
  }

  const [compositionReference, fittingPng, sourceBasePng, tenderPng] = await Promise.all([
    verifyOutfitPng(content, composition, 'Farm Work Cooldown composition'),
    verifyOutfitPng(content, fitting, 'Farm Work Cooldown temporary base'),
    verifyOutfitPng(content, sourceBase, 'Farm Work Cooldown approved BASE05 source'),
    verifyOutfitPng(content, acting, 'Farm Work Cooldown Tender portrait'),
  ])
  return {
    sceneId, outfit, expression, baseArtSlot: 'BASE05', baseArtFile, splashArtFile,
    headOrientation, gaze, framing, pose, lighting, tailPlacement, heatCues, wardrobeAdjustments,
    compositionReference, sourceStudy, approvalRecord,
    temporaryBaseReference: { ...temporaryBase, ...fittingPng, sourceBase: sourceBasePng },
    tenderReference: { ...actingReference, ...tenderPng },
  }
}
