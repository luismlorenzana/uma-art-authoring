import { posix } from 'node:path'
import { farmTransformationBases } from './farm-base-art.mjs'
import { outfitPngPin, verifyOutfitPng } from './farm-outfit-references.js'
import { identity, jsonFile, list, normalSourceFile, row } from './private-art.js'

export const farmTransformationRegister = 'uma-farm/work/magical-transformation/approved-bases.json'

export async function verifyFarmTransformationBases(content: string) {
  const read = (file: string) => row(jsonFile(normalSourceFile(content, file)))
  const register = read(farmTransformationRegister)
  const entries = list(register.bases).map(row)
  if (register.schemaVersion !== 1 || register.kind !== 'farm-magical-transformation-bases' ||
      register.status !== 'locked' || entries.length !== farmTransformationBases.length) {
    throw new Error('Expected both locked Farm magical transformation bases.')
  }
  return Promise.all(farmTransformationBases.map(async base => {
    const entry = entries.find(value => value.variantId === base.variantId)
    if (!entry || entry.outfit !== base.outfit || entry.baseArtNumber !== base.number) {
      throw new Error(`Missing locked ${base.variantId} construction reference.`)
    }
    const pattern = outfitPngPin(entry.pattern)
    const { study: path, version, actorId } = row(entry.source)
    const approval = row(entry.approval)
    if (typeof version !== 'string' || !/^v\d{3,}$/.test(version) || !identity(actorId) ||
        typeof path !== 'string' || !/^uma-farm\/work\/magical-transformation\/[\w-]+\/v\d{3,}\/study\.json$/.test(path) ||
        approval.status !== 'approved' || approval.by !== 'owner' || approval.imageSha256 !== pattern.sha256 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(String(approval.on))) {
      throw new Error(`Invalid ${base.variantId} source or owner approval.`)
    }
    const study = read(path)
    const candidate = list(study.concepts).map(row).find(value => value.variantId === base.variantId)
    const image = row(candidate?.output)
    const sourceApproval = row(candidate?.approval)
    if (study.actorId !== actorId || study.version !== version ||
        candidate?.ownerApproved !== true || candidate.approvedAs !== 'independent-base' ||
        sourceApproval.status !== 'approved' || sourceApproval.by !== 'owner' ||
        sourceApproval.imageSha256 !== pattern.sha256 || sourceApproval.on !== approval.on ||
        typeof image.path !== 'string' || !/^candidate\/[\w-]+\.png$/.test(image.path) ||
        pattern.sha256 !== image.sha256 || pattern.width !== image.width || pattern.height !== image.height) {
      throw new Error(`The locked ${base.variantId} source differs from the approved candidate.`)
    }
    await verifyOutfitPng(content, { ...pattern, path: posix.join(posix.dirname(path), image.path) }, `${base.variantId} source`)
    return { ...base, pattern: await verifyOutfitPng(content, pattern, base.variantId), source: { path, version, actorId }, approval }
  }))
}
