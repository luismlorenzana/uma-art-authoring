import { dirname, join } from 'node:path'
import { assertApprovedOutfitTrial, farmReviewBoard, farmReviewVariant, outfitPngPin, verifyOutfitPng } from './farm-outfit-references.js'
import { identity, jsonFile, list, normalSourceFile, row } from './private-art.js'

const designs = {
  swimsuit: { label: 'swimsuit', variantId: 'VAR04', fitVariantId: 'GROUP-1VAR02' },
  'farm-work': { label: 'Farm Work', variantId: 'VAR02', fitVariantId: 'GROUP-1VAR01' },
  kimono: { label: 'Kimono', variantId: 'VAR01', fitVariantId: 'GROUP-1VAR01' },
} as const

export type FarmSingleOutfit = keyof typeof designs

function kimonoAuthoringLock(value: unknown, pattern: ReturnType<typeof outfitPngPin>) {
  const { mode, springAnchor, garmentDetails } = row(value)
  const spring = outfitPngPin(springAnchor)
  const details = outfitPngPin(garmentDetails)
  if (mode !== 'spring-anchored' || row(garmentDetails).sourceSha256 !== pattern.sha256 ||
      spring.width !== pattern.width || spring.height !== pattern.height) {
    throw new Error('Expected a Spring-anchored Kimono pattern and garment detail sheet.')
  }
  return { mode, springAnchor: spring, garmentDetails: { ...details, sourceSha256: pattern.sha256 } }
}

export function farmSingleOutfitReference(work: string, outfit: FarmSingleOutfit) {
  const design = designs[outfit]
  const manifest = row(jsonFile(normalSourceFile(work, `uma-farm/work/${outfit}/style-reference.json`)))
  const { label, source, fit, pattern } = manifest
  const { board, actorId, version } = row(source)
  const fitVariantId = row(fit).variantId
  const patternPin = outfitPngPin(pattern)
  const fitPin = outfitPngPin(fit)
  if (manifest.schemaVersion !== 1 || manifest.outfit !== outfit || manifest.variantId !== design.variantId ||
      typeof label !== 'string' || !label.trim() || !farmReviewBoard(board) || !identity(actorId) ||
      typeof version !== 'string' || !/^v\d+$/.test(version) || farmReviewVariant(fitVariantId) !== farmReviewVariant(design.fitVariantId) ||
      dirname(patternPin.path) !== `uma-farm/work/outfit-reviews/${outfit}/${version}/candidate`) {
    throw new Error(`Expected the single approved Farm ${design.variantId} ${design.label} reference.`)
  }
  const authoring = outfit === 'kimono' && manifest.authoring !== undefined
    ? kimonoAuthoringLock(manifest.authoring, patternPin) : undefined
  return { variantId: design.variantId, label, source: { board, actorId, version }, pattern: patternPin,
    fit: { variantId: design.fitVariantId, ...fitPin }, ...(authoring ? { authoring } : {}) }
}

export async function verifyFarmSingleOutfitReference(work: string, outfit: FarmSingleOutfit) {
  const reference = farmSingleOutfitReference(work, outfit)
  const styleDir = dirname(reference.pattern.path)
  const manifest = row(jsonFile(normalSourceFile(work, join(styleDir, 'manifest.json'))))
  const matching = list(manifest.trials).map(row).filter(trial =>
    farmReviewBoard(trial.board) === farmReviewBoard(reference.source.board) && trial.actorId === reference.source.actorId && trial.variantId === reference.variantId)
  const trial = matching[0]
  if (manifest.schemaVersion !== 1 || manifest.outfit !== outfit || manifest.version !== reference.source.version ||
      matching.length !== 1 || !trial) throw new Error(`The pinned ${reference.variantId} review approval is missing.`)
  assertApprovedOutfitTrial(trial, reference.pattern, reference.fit, reference.variantId)
  const [pattern, fit] = await Promise.all([
    verifyOutfitPng(work, reference.pattern, reference.variantId), verifyOutfitPng(work, reference.fit, reference.fit.variantId),
  ])
  const base = { ...reference, pattern, fit: { ...fit, variantId: reference.fit.variantId } }
  if (outfit !== 'kimono') return base
  const generation = row(trial.generation)
  if (!reference.authoring) {
    if (typeof generation.operation === 'string' && generation.operation.startsWith('spring-anchored-kimono-')) {
      throw new Error('The approved Spring-anchored Kimono is missing its authoring lock.')
    }
    return base
  }
  const { mode, springAnchor, garmentDetails } = reference.authoring
  const source = row(list(generation.references)[0])
  if (source.role !== 'approved-spring-full-figure' || source.sha256 !== springAnchor.sha256 || source.path !== springAnchor.path) {
    throw new Error('The approved Kimono trial no longer matches its full Spring figure reference.')
  }
  const [spring, details] = await Promise.all([
    verifyOutfitPng(work, springAnchor, 'Kimono full Spring figure'), verifyOutfitPng(work, garmentDetails, 'Kimono garment details'),
  ])
  return { ...base, authoring: { mode, springAnchor: spring, garmentDetails: { ...details, sourceSha256: garmentDetails.sourceSha256 } } }
}
