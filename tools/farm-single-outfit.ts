import { selectAuthoringBand } from '../src/ranker-album-data.js'
import { realpathSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { authoring, content } from '../paths.mjs'
import { enemyMirror } from '../src/lib.js'
import { approvedFarmWardrobePng, selectedFarmBase, farmReviewBoard, outfitPngPin, verifyOutfitPng } from '../src/farm-outfit-references.js'
import { farmSingleOutfitReference, verifyFarmSingleOutfitReference, type FarmSingleOutfit } from '../src/farm-single-outfit.js'
import { farmWorkCooldownSplash } from '../src/farm-work-cooldown.js'
import { installFarmWorkSplash, installKimonoConfession } from '../src/farm-work-album.js'
import { installKimonoBase } from '../src/farm-kimono-base-album.js'
import { checkKimonoCompositionSlot, farmKimonoConfessionSplash, kimonoLovingReference, lockKimonoConfessionComposition } from '../src/farm-kimono-confession.js'
import { franchiseBoardIds } from '../src/franchise-tiers.js'
import { franchiseGalleryBoards, library, universes } from '../src/gallery-data.js'
import { mirror } from '../src/lib.js'
import { identity, jsonFile, normalSourceFile, row } from '../src/private-art.js'

const farm = universes.find(universe => universe.slug === 'farm-life')!
const mounts = { work: authoring, art: mirror, enemy: enemyMirror }
const commands = {
  swimsuit: { command: 'farm:swimsuit', title: 'swimsuit', designKey: 'swimsuit', currentKey: 'currentSwimsuit' },
  'farm-work': { command: 'farm:work', title: 'Farm Work', designKey: 'farmWork', currentKey: 'currentFarmWork' },
  kimono: { command: 'farm:kimono', title: 'Kimono', designKey: 'kimono', currentKey: 'currentKimono' },
} as const

function print(value: unknown) { console.log(JSON.stringify(value, null, 2)) }

async function waterlineSplash() {
  const sceneId = 'swimsuit-waterline-recline'
  const splashArtFile = `${sceneId}.png`
  const lock = row(jsonFile(normalSourceFile(content, 'uma-farm/work/swimsuit/waterline-recline-splash.json')))
  const { selectedOn, headOrientation, gaze, framing, pose, tailPlacement, approvalRecord } = lock
  const sourceStudy = row(lock.sourceStudy)
  const { path, actorId, revision } = sourceStudy
  const pin = outfitPngPin(lock.compositionReference)
  if (lock.schemaVersion !== 1 || lock.status !== 'locked' || lock.sceneId !== sceneId || lock.outfit !== 'swimsuit' ||
      lock.expression !== 'tender' || lock.splashArtFile !== splashArtFile || !pin.path.endsWith(`/${splashArtFile}`) ||
      typeof selectedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(selectedOn) ||
      ![headOrientation, gaze, framing, pose, tailPlacement].every(value => typeof value === 'string' && value.trim()) ||
      !identity(actorId) || typeof revision !== 'string' || !/^v\d{3,}$/.test(revision) ||
      typeof path !== 'string' || !/^uma-farm\/roster\/(?:[\w-]+\/)+study\.json$/.test(path) ||
      typeof approvalRecord !== 'string' || approvalRecord !== path.replace(/study\.json$/, 'approval.json')) {
    throw new Error('Invalid Waterline Recline composition lock.')
  }

  const approval = row(jsonFile(normalSourceFile(content, approvalRecord)))
  const study = row(jsonFile(normalSourceFile(content, path)))
  if (approval.schemaVersion !== 1 || approval.status !== 'approved' || approval.by !== 'owner' ||
      approval.approvedAs !== 'composition-reference' || approval.actorId !== actorId || approval.sceneId !== sceneId ||
      approval.revision !== revision || approval.on !== selectedOn || approval.imageSha256 !== pin.sha256 ||
      approval.albumImage !== pin.path || study.actorId !== actorId || study.revision !== revision ||
      study.status !== 'approved' || study.albumSceneId !== sceneId || study.albumImage !== pin.path ||
      row(study.candidate).sha256 !== pin.sha256) throw new Error('The Waterline Recline composition approval has changed.')

  const compositionReference = await verifyOutfitPng(content, pin, 'Waterline Recline composition')
  return { sceneId, outfit: 'swimsuit', expression: 'tender', headOrientation, gaze, framing, pose, tailPlacement,
    baseArtFile: 'swimsuit.png', splashArtFile, compositionReference, sourceStudy, approvalRecord }
}

async function run(outfit: FarmSingleOutfit) {
  const { command, title, designKey, currentKey } = commands[outfit]
  const canInstall = outfit === 'farm-work' || outfit === 'kimono'
  const readSplash = () => outfit === 'farm-work' ? farmWorkCooldownSplash(content)
    : outfit === 'kimono' ? farmKimonoConfessionSplash(content) : waterlineSplash()
  const splashUsage = `
pnpm ${command} --splash-queue [--board <board>] [--tier <1-4> | --dlc <1-4>]
pnpm ${command} --splash --actor <ranker-id> [--board <board>]`
  const installUsage = outfit === 'kimono' ? '[--replaces-sha256 <digest>] [--composition-reference]' : '--replaces-sha256 <digest>'
  const usage = `pnpm ${command} --check
pnpm ${command} --queue [--board <board>] [--tier <1-4> | --dlc <1-4>]
pnpm ${command} --actor <ranker-id> [--board <board>]${splashUsage}${canInstall ? `
pnpm ${command} --actor <ranker-id> --board <board> --install-splash <candidate-version> --approved-sha256 <digest> --approved-on <date> ${installUsage} [--dry-run]` : ''}${outfit === 'kimono' ? `
pnpm ${command} --actor <ranker-id> --board <board> --install-base <candidate-version> --approved-sha256 <digest> --replaces-sha256 <digest> --approved-on <date> [--dry-run]` : ''}
Boards: ${franchiseBoardIds.map(farmReviewBoard).join(', ')}`
  const { values } = parseArgs({ options: {
    help: { type: 'boolean' }, check: { type: 'boolean' }, queue: { type: 'boolean' },
    actor: { type: 'string' }, board: { type: 'string' }, tier: { type: 'string' }, dlc: { type: 'string' },
    splash: { type: 'boolean' }, 'splash-queue': { type: 'boolean' },
    ...(canInstall ? { 'install-splash': { type: 'string' }, 'approved-sha256': { type: 'string' },
      'replaces-sha256': { type: 'string' }, 'approved-on': { type: 'string' }, 'dry-run': { type: 'boolean' } } as const : {}),
    ...(outfit === 'kimono' ? { 'composition-reference': { type: 'boolean' }, 'install-base': { type: 'string' } } as const : {}),
  } })
  if (values.help || Object.keys(values).length === 0) return console.log(usage)
  const { check, queue, actor, board, tier, splash, 'splash-queue': splashQueue } = values
  const dlc = values.dlc
  const selectedBand = selectAuthoringBand(tier, dlc)
  const { 'install-splash': install, 'approved-sha256': sha256, 'replaces-sha256': replacesSha256,
    'approved-on': approvedOn, 'dry-run': dryRun, 'composition-reference': compositionReference, 'install-base': installBase } = values
  const installing = install !== undefined || installBase !== undefined
  if ([check, queue, splashQueue, actor !== undefined].filter(Boolean).length !== 1 || (splash && actor === undefined) ||
      (board !== undefined && (check || !farmReviewBoard(board))) ||
      (selectedBand !== undefined && !queue && !splashQueue && !actor) ||
      (actor !== undefined && !identity(actor)) ||
      (installBase !== undefined && (!installBase || install !== undefined || compositionReference || !replacesSha256)) ||
      (installing ? !((install || installBase) && actor && board && sha256 && (outfit === 'kimono' || replacesSha256) && approvedOn && !splash) :
        [sha256, replacesSha256, approvedOn, dryRun, compositionReference].some(value => value !== undefined))) throw new Error(usage)

  const reference = queue || splashQueue || splash || installing
    ? farmSingleOutfitReference(authoring, outfit) : await verifyFarmSingleOutfitReference(authoring, outfit)
  const fit = outfit === 'farm-work' ? { ...reference.pattern, variantId: reference.variantId } : reference.fit
  const boards = franchiseGalleryBoards(mounts, farm, dlc !== undefined)
  if (!franchiseBoardIds.every(id => boards.some(board => farmReviewBoard(board.id) === farmReviewBoard(id)))) throw new Error('Install the Farm Ranker boards first.')

  const placements = boards.flatMap(group => group.members.flatMap(member => member.identity && member.spot ? [{
    member, rank: { board: group.id, tier: member.tier, spot: member.spot, actorId: member.identity,
      name: member.name, rankerRevision: group.revision, variantId: reference.variantId },
  }] : []))
  if (check) return print({ ...reference, fit, ...(outfit === 'farm-work' ? { approvalFit: reference.fit } : {}),
    placements: placements.length })

  const matches = placements.filter(({ rank }) => (!board || farmReviewBoard(rank.board) === farmReviewBoard(board)) && (!selectedBand || rank.tier === selectedBand) &&
    (!actor || rank.actorId === actor))
  if (queue || splashQueue) {
    const characters = matches.map(({ rank }) => rank).sort((a, b) => a.tier.localeCompare(b.tier) || a.spot - b.spot)
    return print(splashQueue ? { ...await readSplash(), characters } : characters)
  }
  if (matches.length !== 1) throw new Error('Expected one ranked actor. Use --queue to find the ID and board.')

  const { member, rank } = matches[0]!
  if (installBase && sha256 && replacesSha256 && approvedOn) {
    const actorFolder = relative(realpathSync(content), realpathSync(member.folder)).split(sep).join('/')
    return print(installKimonoBase(content, { actorFolder, actorId: rank.actorId, candidateVersion: installBase, sha256, replacesSha256, approvedOn }, { dryRun }))
  }
  if (install && sha256 && approvedOn) {
    const album = relative(realpathSync(content), realpathSync(member.folder)).split(sep).join('/') + '/splash-art'
    const selection = { album, candidateVersion: install, sha256, replacesSha256, approvedOn }
    if (outfit === 'kimono') {
      if (compositionReference) await checkKimonoCompositionSlot(content, sha256)
      const result = installKimonoConfession(content, selection, { id: rank.actorId, key: member.key, name: member.name }, { dryRun })
      const lock = compositionReference && !dryRun
        ? await lockKimonoConfessionComposition(content, { actorId: rank.actorId, approvedOn, sourceStudy: result.sourceStudy, image: result.image }) : undefined
      return print({ ...result, ...(lock ? { compositionLock: lock } : {}) })
    }
    if (outfit === 'farm-work' && replacesSha256) {
      return print(installFarmWorkSplash(content, { ...selection, replacesSha256 }, { dryRun }))
    }
  }
  if (splash) {
    const [scene, wardrobe] = await Promise.all([readSplash(), approvedFarmWardrobePng(mounts, content, member, outfit)])
    const approved = wardrobe && (wardrobe.publishedSha256 || wardrobe.assetId) && selectedFarmBase(wardrobe)
      ? { ...wardrobe, path: relative(realpathSync(content), wardrobe.file).split(sep).join('/') } : null
    const actorFolder = relative(content, member.folder).split(sep).join('/')
    if (outfit === 'kimono') {
      if (!approved) return print({ ...rank, ...scene, actorFolder, status: 'Awaiting approved Kimono BASE07' })
      const acting = await kimonoLovingReference(content, actorFolder, rank.actorId, approved.sha256)
      const type = member.album === 'franchise' ? 'characters' : member.album
      const kimono = library(mounts, farm, type).portraits(member).find(set => set.label === 'Kimono')
      const existingLoving = kimono?.states.find(state => state.label === 'Loving')
      const authoringInputs = [
        { role: 'approved-base07', image: approved },
        { role: 'fitted-loving', image: acting.portrait ?? null },
        { role: 'approved-composition', image: scene.compositionReference },
      ]
      return print({ ...rank, ...scene, actorFolder, status: acting.portrait ? 'Ready for Kimono Confession authoring' : acting.status,
        references: { kimono: approved, loving: acting, garmentDetails: reference.authoring?.garmentDetails,
          ...(!acting.portrait && existingLoving ? { expressionGuide: { ...existingLoving, base: existingLoving.base ?? kimono?.base } } : {}) },
        authoringInputs })
    }
    if (outfit === 'farm-work') {
      const status = !approved ? 'Awaiting approved Farm Work BASE05'
        : scene.sourceStudy.actorId === rank.actorId ? 'Approved Farm Work Cooldown composition reference'
          : 'Ready for temporary Farm Work base authoring'
      return print({ ...rank, ...scene, actorFolder, status, references: { farmWork: approved } })
    }
    return print({ ...rank, ...scene, actorFolder,
      status: approved ? 'Ready for Waterline Recline authoring' : 'Awaiting approved Swimsuit', references: { swimsuit: approved } })
  }
  const type = member.album === 'franchise' ? 'characters' : member.album
  const [spring, current, gardenParty] = await Promise.all([
    approvedFarmWardrobePng(mounts, content, member, 'spring'), library(mounts, farm, type).wardrobeLook(member, outfit),
    outfit === 'farm-work' ? approvedFarmWardrobePng(mounts, content, member, 'garden-party') : undefined,
  ])
  const authoringInputs = reference.authoring ? [
    { role: 'figure-and-identity', image: spring ?? null },
    { role: 'garment-only', image: reference.authoring.garmentDetails },
  ] : undefined
  print({ ...rank, status: spring || gardenParty ? `Ready for ${title} authoring` : 'Awaiting approved Spring',
    references: { spring: spring ?? null, ...(outfit === 'farm-work' ? { gardenParty: gardenParty ?? null } : {}),
      [designKey]: reference.pattern, fit }, ...(authoringInputs ? { authoringInputs } : {}), [currentKey]: current ?? null })
}

export function runFarmSingleOutfit(outfit: FarmSingleOutfit) {
  return run(outfit).catch(error => { console.error(error.message); process.exitCode = 1 })
}
