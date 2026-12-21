import { existsSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { outfitPngPin, verifyOutfitPng } from './farm-outfit-references.js'
import { identity, jsonFile, list, normalSourceFile, row } from './private-art.js'

const sceneId = 'kimono-confession'
const outfit = 'kimono'
const expression = 'loving'
const splashArtFile = `${sceneId}.png`
const lockPath = 'uma-farm/work/kimono/confession-splash.json'

type Composition = { actorId: string; approvedOn: string; sourceStudy: string; image: ReturnType<typeof outfitPngPin> }

function read(content: string, file: string) {
  return row(jsonFile(normalSourceFile(content, file)))
}

async function checkedComposition(content: string, { actorId, approvedOn, sourceStudy, image }: Composition) {
  const directory = posix.dirname(image.path)
  const album = posix.dirname(directory)
  if (!identity(actorId) || !/^\d{4}-\d{2}-\d{2}$/.test(approvedOn) ||
      !/^uma-farm\/roster\/(?:[\w-]+\/)+splash-art\/v\d{3,}$/.test(directory) ||
      image.path !== `${directory}/${splashArtFile}` ||
      !sourceStudy.startsWith(`${album}/${sceneId}/`) || !/\/v\d{3,}\/candidate\/study\.json$/.test(sourceStudy)) {
    throw new Error('Invalid Kimono Confession composition paths.')
  }
  const manifest = read(content, `${directory}/manifest.json`)
  const entries = list(manifest.assets).map(row).filter(entry => entry.scene === sceneId && entry.outfit === outfit)
  const entry = entries[0]
  const approval = row(entry?.approval ?? {})
  const study = read(content, sourceStudy)
  const candidate = outfitPngPin(study.candidate)
  if (entries.length !== 1 || entry?.expression !== expression || entry.image !== splashArtFile ||
      entry.sourceStudy !== sourceStudy || entry.sha256 !== image.sha256 ||
      approval.status !== 'approved' || approval.by !== 'owner' || approval.on !== approvedOn || approval.imageSha256 !== image.sha256 ||
      study.actorId !== actorId || study.sceneId !== sceneId || study.outfit !== outfit || study.expression !== expression ||
      candidate.sha256 !== image.sha256 || candidate.width !== image.width || candidate.height !== image.height) {
    throw new Error('The exact approved Kimono Confession composition has changed.')
  }
  return verifyOutfitPng(content, image, 'Kimono Confession composition')
}

export async function farmKimonoConfessionSplash(content: string) {
  const lock = read(content, lockPath)
  const source = row(lock.source)
  if (lock.schemaVersion !== 1 || lock.status !== 'locked' || lock.sceneId !== sceneId || lock.outfit !== outfit ||
      lock.expression !== expression || !identity(source.actorId) || typeof source.study !== 'string' || typeof source.approvedOn !== 'string') {
    throw new Error('Invalid Kimono Confession composition lock.')
  }
  const compositionReference = await checkedComposition(content, { actorId: source.actorId, approvedOn: source.approvedOn,
    sourceStudy: source.study, image: outfitPngPin(lock.compositionReference) })
  return {
    sceneId, outfit, expression, baseArtSlot: 'BASE07', wardrobeVariantId: 'VAR01', baseArtFile: 'kimono.png', splashArtFile,
    headOrientation: 'Frontal and level, with the face square to the lens.',
    gaze: 'Both eyes meet the camera directly with the wearer’s Loving expression.',
    pose: 'Centered recline on layered cushions, hands supported, knees evenly raised and apart, feet supported on separate cushions.',
    framing: 'Frontal 16:9 view with normal perspective and the full individual figure in frame.',
    setting: 'Outdoor festival terrace at night, with warm paper lanterns and a cool indigo background.',
    compositionReference, sourceStudy: { actorId: source.actorId, path: source.study, approvedOn: source.approvedOn },
  }
}

export async function checkKimonoCompositionSlot(content: string, sha256: string) {
  if (existsSync(join(content, lockPath)) && (await farmKimonoConfessionSplash(content)).compositionReference.sha256 !== sha256) {
    throw new Error('A different Kimono Confession composition is already locked.')
  }
}

export async function lockKimonoConfessionComposition(content: string, selected: Composition) {
  await checkKimonoCompositionSlot(content, selected.image.sha256)
  if (existsSync(join(content, lockPath))) return lockPath
  await checkedComposition(content, selected)
  const directory = dirname(normalSourceFile(content, 'uma-farm/work/kimono/style-reference.json'))
  writeFileSync(join(directory, 'confession-splash.json'), JSON.stringify({
    schemaVersion: 1, status: 'locked', sceneId, outfit, expression,
    compositionReference: selected.image,
    source: { actorId: selected.actorId, study: selected.sourceStudy, approvedOn: selected.approvedOn },
  }, null, 2) + '\n', { flag: 'wx' })
  return lockPath
}

export async function kimonoLovingReference(content: string, actorFolder: string, actorId: string, sourceBaseSha256: string) {
  const expressionFolder = `${actorFolder}/dialogue-portraits/kimono-loving`
  const pointer = `${expressionFolder}/active-study.json`
  if (!existsSync(join(content, pointer))) return { status: 'Prepare Loving on the current BASE07', expressionFolder }
  const study = read(content, pointer)
  if (study.schemaVersion !== 1 || study.actorId !== actorId || study.outfit !== outfit || study.expression !== expression ||
      (study.status !== 'working' && study.status !== 'approved')) throw new Error('Invalid matched Kimono Loving selection.')
  if (study.sourceBaseSha256 !== sourceBaseSha256) return { status: 'Refit Loving on the current BASE07', expressionFolder }
  const pin = outfitPngPin(study.portrait)
  const fittingPath = `${actorFolder}/base-art/kimono/`
  const fitting = pin.path.startsWith(fittingPath) && /^v\d{3,}\/candidate\/references\/kimono-loving\.png$/.test(pin.path.slice(fittingPath.length))
  if (!pin.path.startsWith(`${expressionFolder}/`) && !pin.path.startsWith(`${actorFolder}/splash-art/${sceneId}/`) && !fitting) {
    throw new Error('The fitted Loving portrait must belong to this actor.')
  }
  if (study.status === 'approved') {
    const approval = row(study.approval ?? {})
    if (approval.status !== 'approved' || approval.by !== 'owner' || approval.imageSha256 !== pin.sha256) {
      throw new Error('The approved Kimono Loving portrait hash changed.')
    }
  }
  return { status: study.status, expressionFolder, sourceBaseSha256, portrait: await verifyOutfitPng(content, pin, 'Fitted Kimono Loving portrait') }
}
