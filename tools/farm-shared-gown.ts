import { selectAuthoringBand } from '../src/ranker-album-data.js'
import { parseArgs } from 'node:util'
import { existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { authoring, content } from '../paths.mjs'
import { enemyMirror } from '../src/lib.js'
import { approvedFarmWardrobePng, selectedFarmBase, assertApprovedOutfitTrial, farmReviewBoard, farmReviewVariant, outfitPngPin, verifyOutfitPng } from '../src/farm-outfit-references.js'
import { franchiseBoardIds } from '../src/franchise-tiers.js'
import { franchiseGalleryBoards, library, universes } from '../src/gallery-data.js'
import { mirror } from '../src/lib.js'
import { identity, jsonFile, list, normalSourceFile, row } from '../src/private-art.js'

const variants = ['VAR01', 'VAR02', 'VAR03', 'VAR04', 'VAR05'] as const
const mounts = { work: authoring, art: mirror, enemy: enemyMirror }
const farm = universes.find(universe => universe.slug === 'farm-life')!
const outfits = {
  dinner: { title: 'Dinner', fitVariantId: 'GROUP-1VAR02', currentKey: 'currentDinner',
    splash: { sceneId: 'dinner-garden-date', expression: 'tender', study: 'garden-date', file: 'dinner-garden-date.png' } },
  wedding: { title: 'Wedding', fitVariantId: 'GROUP-1VAR01', currentKey: 'currentWedding',
    splash: { sceneId: 'wedding', expression: 'tearful-joy', study: 'cathedral', file: 'wedding-cathedral.png' } },
} as const

type Outfit = keyof typeof outfits

async function loadSplash(outfit: Outfit) {
  const { title, splash: { sceneId, expression, study, file } } = outfits[outfit]
  const lock = row(jsonFile(normalSourceFile(content, `uma-farm/work/${outfit}/${study}-splash.json`)))
  const { headOrientation, gaze, approvalRecord } = lock
  if (lock.schemaVersion !== 1 || lock.status !== 'locked' || lock.sceneId !== sceneId ||
      lock.outfit !== outfit || lock.expression !== expression ||
      typeof headOrientation !== 'string' || !headOrientation.trim() || typeof gaze !== 'string' || !gaze.trim()) {
    throw new Error(`Invalid ${title} splash composition lock.`)
  }
  const compositionReference = outfitPngPin(lock.compositionReference)
  const expectedReceipt = compositionReference.path.replace(/[^/]+$/, 'approval.json')
  if (approvalRecord !== expectedReceipt) throw new Error(`The ${title} composition is missing its approval record.`)
  const approval = row(jsonFile(normalSourceFile(content, expectedReceipt)))
  if (approval.sceneId !== sceneId || approval.status !== 'approved' || approval.by !== 'owner' ||
      approval.imageSha256 !== compositionReference.sha256) {
    throw new Error(`The pinned ${title} composition approval has changed.`)
  }
  await verifyOutfitPng(content, compositionReference, sceneId)
  return { sceneId, outfit, expression, headOrientation, gaze, compositionReference, splashArtFile: file }
}

async function weddingActing(folder: string, wardrobe: { sha256: string; width: number; height: number }) {
  const expressionFolder = `${relative(authoring, folder).replaceAll('\\', '/')}/dialogue-portraits/wedding-tearful-joy`
  const pending = { status: 'Awaiting approved Wedding Tearful Joy expression', expressionFolder }
  const pointer = `${expressionFolder}/active-study.json`
  if (!existsSync(join(content, pointer))) return pending
  const version = row(jsonFile(normalSourceFile(content, pointer))).activeVersion
  if (typeof version !== 'string' || !/^v\d+$/.test(version)) throw new Error('Invalid selected Wedding expression version.')
  const directory = `${expressionFolder}/${version}`
  const studyPath = `${directory}/study.json`
  const study = row(jsonFile(normalSourceFile(content, studyPath)))
  const approval = row(study.approval)
  const state = list(study.states).map(row).find(s => s.outfit === 'wedding' && s.expression === 'tearful-joy')
  if (study.schemaVersion !== 1 || study.kind !== 'portrait-first-study' || approval.status !== 'approved' ||
      approval.by !== 'owner' || !state || state.sourceBaseSha256 !== wardrobe.sha256 || row(study.sourceWardrobe).sha256 !== wardrobe.sha256) return pending
  const pin = list(approval.states).map(row).find(p => p.key === `${state.character}--wedding--tearful-joy`)
  const base = row(state.fullBodyPreview), portrait = row(state.finished)
  if (!pin || pin.neutralSha256 !== row(state.neutral).sha256 || pin.fullBodySha256 !== base.sha256 ||
      pin.finishedSha256 !== portrait.sha256 || pin.sourceBaseSha256 !== wardrobe.sha256 ||
      typeof base.path !== 'string' || typeof portrait.path !== 'string') throw new Error('The approved Wedding expression pins changed.')
  const [fittedBase, finishedPortrait] = await Promise.all([
    verifyOutfitPng(content, outfitPngPin({ ...base, path: `${directory}/${base.path}`, width: wardrobe.width, height: wardrobe.height }), 'Wedding fitted base'),
    verifyOutfitPng(content, outfitPngPin({ ...portrait, path: `${directory}/${portrait.path}`, width: 525, height: 700 }), 'Wedding Tearful Joy portrait'),
  ])
  return { status: 'Ready for Wedding splash authoring', expressionFolder, studyPath, fittedBase, finishedPortrait }
}

function loadStyles(outfit: Outfit) {
  const { title, fitVariantId } = outfits[outfit]
  const styleLibrary = `uma-farm/work/${outfit}/style-library.json`
  const manifest = row(jsonFile(normalSourceFile(content, styleLibrary)))
  const { board, version } = row(manifest.source)
  if (manifest.schemaVersion !== 1 || manifest.outfit !== outfit || farmReviewBoard(board) !== 'group-1' ||
      typeof version !== 'string' || !/^v\d+$/.test(version) || farmReviewVariant(row(manifest.fit).variantId) !== farmReviewVariant(fitVariantId)) {
    throw new Error(`Invalid Farm ${title} style library.`)
  }
  const approvedDir = `uma-farm/work/outfit-reviews/${outfit}/${version}/candidate`
  const styles = list(manifest.styles).map(value => {
    const { actorId, variantId, label, pattern } = row(value)
    const approvedVariant = variants.find(id => id === variantId)
    const pin = outfitPngPin(pattern)
    if (!identity(actorId) || !approvedVariant || typeof label !== 'string' || !label.trim() ||
        !pin.path.startsWith(approvedDir + '/') || pin.path.split('/').length !== approvedDir.split('/').length + 1) {
      throw new Error(`Invalid approved ${title} style.`)
    }
    return { actorId, variantId: approvedVariant, label, pattern: pin }
  })
  if (styles.length !== variants.length || variants.some(id => !styles.some(style => style.variantId === id)) ||
      new Set(styles.map(style => style.actorId)).size !== variants.length ||
      new Set(styles.map(style => style.pattern.sha256)).size !== variants.length) {
    throw new Error(`Expected five distinct approved ${title} styles.`)
  }
  return { source: { board, version }, approvedDir, fit: { variantId: fitVariantId, ...outfitPngPin(manifest.fit) }, styles }
}

function print(value: unknown) { console.log(JSON.stringify(value, null, 2)) }

async function run(outfit: Outfit) {
  const { title, currentKey } = outfits[outfit]
  const usage = `pnpm farm:${outfit} --check
pnpm farm:${outfit} --queue [--board <board>] [--tier <1-4> | --dlc <1-4>]
pnpm farm:${outfit} --actor <ranker-id> [--board <board>]
pnpm farm:${outfit} --splash-queue [--board <board>] [--tier <1-4> | --dlc <1-4>]
pnpm farm:${outfit} --splash --actor <ranker-id> [--board <board>]
Boards: ${franchiseBoardIds.map(farmReviewBoard).join(', ')}`
  const { values } = parseArgs({ options: {
    help: { type: 'boolean' }, check: { type: 'boolean' }, queue: { type: 'boolean' },
    'splash-queue': { type: 'boolean' }, splash: { type: 'boolean' },
    actor: { type: 'string' }, board: { type: 'string' }, tier: { type: 'string' }, dlc: { type: 'string' },
  } })
  if (values.help || Object.keys(values).length === 0) return console.log(usage)
  const { check, queue, 'splash-queue': splashQueue, splash, actor, board, tier } = values
  const dlc = values.dlc
  const selectedBand = selectAuthoringBand(tier, dlc)
  if ([check, queue, splashQueue, actor !== undefined].filter(Boolean).length !== 1 ||
      (splash && actor === undefined) ||
      (board !== undefined && (check || !farmReviewBoard(board))) ||
      (selectedBand !== undefined && !queue && !splashQueue && !actor) ||
      (actor !== undefined && !identity(actor))) throw new Error(usage)

  const { source, approvedDir, fit, styles } = loadStyles(outfit)
  const boards = franchiseGalleryBoards(mounts, farm, dlc !== undefined)
  if (!franchiseBoardIds.every(id => boards.some(board => farmReviewBoard(board.id) === farmReviewBoard(id)))) throw new Error('Install the Farm Ranker boards first.')
  const placements = boards.flatMap(group => group.members.flatMap(member => {
    if (!member.identity || !member.spot) return []
    const anchor = farmReviewBoard(group.id) === farmReviewBoard(source.board) ? styles.find(style => style.actorId === member.identity) : undefined
    const variantId = anchor?.variantId ?? variants[(member.spot - 1) % variants.length]!
    return [{ member, rank: { board: group.id, tier: member.tier, spot: member.spot, actorId: member.identity,
      name: member.name, rankerRevision: group.revision, variantId } }]
  }))
  const matches = placements.filter(({ rank }) => (!board || farmReviewBoard(rank.board) === farmReviewBoard(board)) && (!selectedBand || rank.tier === selectedBand) &&
    (!actor || rank.actorId === actor))
  if (queue || splashQueue) {
    const characters = matches.map(({ rank }) => rank).sort((a, b) => a.tier.localeCompare(b.tier) || a.spot - b.spot)
    return print(splashQueue ? { ...await loadSplash(outfit), characters } : characters)
  }

  const approval = row(jsonFile(normalSourceFile(content, approvedDir + '/manifest.json')))
  if (approval.schemaVersion !== 1 || approval.outfit !== outfit || approval.version !== source.version) {
    throw new Error(`The pinned ${title} review is unavailable.`)
  }
  const trials = list(approval.trials).map(row)
  async function verify(style: typeof styles[number]) {
    const rows = trials.filter(t => farmReviewBoard(t.board) === farmReviewBoard(source.board) && t.actorId === style.actorId && t.variantId === style.variantId)
    if (rows.length !== 1 || !rows[0]) throw new Error(`Missing approved ${title} ${style.variantId} study.`)
    assertApprovedOutfitTrial(rows[0], style.pattern, fit, style.variantId)
    return { ...style, pattern: await verifyOutfitPng(content, style.pattern, style.variantId) }
  }
  const verifiedFit = { ...await verifyOutfitPng(content, fit, fit.variantId), variantId: fit.variantId }
  if (check) return print({ source, fit: verifiedFit, styles: await Promise.all(styles.map(verify)), placements: placements.length })

  if (matches.length !== 1) throw new Error('Expected one ranked actor. Use --queue to find the ID and board.')
  const { member, rank } = matches[0]!
  const style = styles.find(style => style.variantId === rank.variantId)!
  if (splash) {
    const [scene, current] = await Promise.all([loadSplash(outfit), approvedFarmWardrobePng(mounts, content, member, outfit)])
    if (outfit === 'wedding') {
      if (!current || !selectedFarmBase(current)) throw new Error('Select an exact owner-approved Wedding outfit before splash authoring.')
      const acting = await weddingActing(member.folder, current)
      return print({ ...rank, ...scene, ...acting, wardrobe: { ...current, source: 'character-album' },
        ...('fittedBase' in acting ? { authoringInputs: [acting.fittedBase, acting.finishedPortrait, scene.compositionReference] } : {}) })
    }
    const registered = current && (current.publishedSha256 || current.variantId === rank.variantId) && selectedFarmBase(current)
    if (!registered && farmReviewBoard(rank.board) === farmReviewBoard(source.board) && rank.actorId === style.actorId) {
      const { pattern } = await verify(style)
      return print({ ...rank, ...scene, wardrobe: { ...pattern, variantId: style.variantId, source: 'registered-anchor' } })
    }
    if (!current) throw new Error('Select an exact owner-approved Dinner outfit for this character before splash authoring.')
    return print({ ...rank, ...scene, wardrobe: { ...current, source: 'character-album' } })
  }
  const type = member.album === 'franchise' ? 'characters' : member.album
  const [spring, garment, current] = await Promise.all([
    approvedFarmWardrobePng(mounts, content, member, 'spring'), verify(style), library(mounts, farm, type).wardrobeLook(member, outfit),
  ])
  print({ ...rank, status: spring ? `Ready for ${title} authoring` : 'Awaiting approved Spring',
    references: { spring: spring ?? null, [outfit]: garment, fit: verifiedFit }, [currentKey]: current ?? null })
}

export function runFarmSharedGown(outfit: Outfit) {
  return run(outfit).catch(error => { console.error(error.message); process.exitCode = 1 })
}
