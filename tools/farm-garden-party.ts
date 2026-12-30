import { selectAuthoringBand } from '../src/ranker-album-data.js'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { authoring, content } from '../paths.mjs'
import { enemyMirror } from '../src/lib.js'
import { approvedFarmWardrobePng, selectedFarmBase, farmOutfitVariantFor as variantFor, farmReviewBoard, farmReviewVariant, inspectOutfitPng } from '../src/farm-outfit-references.js'
import { franchiseBoardIds } from '../src/franchise-tiers.js'
import { franchiseGalleryBoards, universes, type FranchiseBoardEntry } from '../src/gallery-data.js'
import { mirror } from '../src/lib.js'
import { hash, identity, jsonFile, list, normalSourceFile, row } from '../src/private-art.js'

const outfit = 'garden-party'
const fitVariantId = 'GROUP-1VAR02'
const styleLibrary = 'uma-farm/work/garden-party/style-library.json'
const flowerBedLock = 'uma-farm/work/garden-party/flower-bed-splash.json'
const flowerBedScene = 'garden-party-flower-bed'
const flowerBedExpression = 'tender'
const farm = universes.find(universe => universe.slug === 'farm-life')!
// Read the installed cast index, which is also the source for the authoring checklist.
const mounts = { work: authoring, art: mirror, enemy: enemyMirror }
const usage = `pnpm farm:garden-party --check
pnpm farm:garden-party --styles [--board <board>]
pnpm farm:garden-party --queue [--board <board>] [--tier <1-4> | --dlc <1-4>]
pnpm farm:garden-party --splash-queue [--board <board>] [--tier <1-4> | --dlc <1-4>]
pnpm farm:garden-party --actor <id> [--board <board>]
pnpm farm:garden-party --board <board> (--tier <1-4> | --dlc <1-4>) --spot <number>
pnpm farm:garden-party --splash --actor <id> [--board <board>]
Boards: ${franchiseBoardIds.map(farmReviewBoard).join(', ')}`

const integer = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0
const rosterPng = (value: unknown): value is string => typeof value === 'string' &&
  /^uma-farm\/(?:roster\/|work\/outfit-reviews\/)(?:[\w-]+\/)+[\w-]+\.png$/i.test(value)

function loadStyles() {
  const manifest = row(jsonFile(normalSourceFile(content, styleLibrary)))
  if (manifest.schemaVersion !== 1 || manifest.outfit !== outfit || farmReviewVariant(manifest.fitVariantId) !== fitVariantId) {
    throw new Error('Invalid Garden Party style library header.')
  }
  const styles = list(manifest.styles).map(value => {
    const { board: originalBoard, variantId: originalId, actorId, anchorSlot, label, assetId, image, review, approvalRecord } = row(value)
    const board = farmReviewBoard(originalBoard)
    const variantId = farmReviewVariant(originalId)
    const { path, width, height, sha256 } = row(image)
    if (!board || !integer(anchorSlot) || !identity(actorId) || !identity(assetId) ||
        typeof label !== 'string' || !label.trim() || typeof variantId !== 'string' ||
        !/^GROUP-[1-5]VAR0[1-5]$/.test(variantId) || !variantId.startsWith(board.toUpperCase() + 'VAR') ||
        !rosterPng(path) || !integer(width) || !integer(height) || !hash(sha256)) {
      throw new Error('Invalid approved Garden Party style entry.')
    }
    const style = { variantId, board, actorId, anchorSlot, label, assetId, image: { path, width, height, sha256 } }
    if (review !== undefined && approvalRecord === undefined) {
      const { version, path: reviewPath } = row(review)
      if (typeof version !== 'string' || !/^v\d+$/.test(version) || !rosterPng(reviewPath) ||
          !reviewPath.startsWith(`uma-farm/work/outfit-reviews/${outfit}/${version}/candidate/`)) {
        throw new Error('Invalid Garden Party review pin.')
      }
      return { ...style, review: { version, path: reviewPath } }
    }
    if (review === undefined && typeof approvalRecord === 'string' &&
        /^uma-farm\/(?:work\/outfit-reviews\/garden-party\/v\d+\/candidate|roster\/actors\/soul-[a-f0-9-]{36}\/v\d+)\/manifest\.json$/.test(approvalRecord)) {
      return { ...style, approvalRecord }
    }
    throw new Error('A Garden Party style needs exactly one approval reference.')
  })
  const byVariant = new Map(styles.map(style => [style.variantId, style]))
  const byAnchor = new Map(styles.map(style => [`${style.board}/${style.actorId}`, style]))
  const expected = franchiseBoardIds.flatMap(board => [1, 2, 3, 4, 5].map(spot => farmReviewVariant(variantFor(board, spot)) ?? ''))
  const retiredIds = list(manifest.retiredVariantIds ?? [])
  const retired = new Set(retiredIds)
  const fit = byVariant.get(fitVariantId)
  if ((manifest.retiredVariantIds !== undefined && !Array.isArray(manifest.retiredVariantIds)) ||
      !fit || retired.size !== retiredIds.length || retiredIds.some(id => typeof id !== 'string' || !expected.includes(id) || byVariant.has(id)) ||
      styles.length + retired.size !== expected.length || byAnchor.size !== styles.length ||
      expected.some(id => !byVariant.has(id) && !retired.has(id)) ||
      new Set(styles.map(style => style.image.sha256)).size !== styles.length) {
    throw new Error('Every Garden Party design needs one approved anchor or an explicit retirement.')
  }
  return { styles, byVariant, byAnchor, fit, retired }
}

type Style = ReturnType<typeof loadStyles>['fit']

async function inspectStyle(style: Style, path = style.image.path) {
  const png = await inspectOutfitPng(normalSourceFile(content, path), style.variantId, style.image.sha256)
  if (png.width !== style.image.width || png.height !== style.image.height) {
    throw new Error(`${style.variantId} dimensions changed.`)
  }
  return png
}

async function verifyStyle(style: Style) {
  const image = await inspectStyle(style)
  if (style.review) {
    await inspectStyle(style, style.review.path)
    return image
  }
  if (!style.approvalRecord) throw new Error('Missing Garden Party approval record.')
  const file = style.approvalRecord
  const manifest = row(jsonFile(normalSourceFile(content, file)))
  const matchesPin = (asset: Record<string, unknown>) =>
    asset.sha256 === image.sha256 && asset.width === image.width && asset.height === image.height
  const approved = (entry: Record<string, unknown>) => {
    if (!entry.approval) return false
    const approval = row(entry.approval)
    return approval.status === 'approved' && approval.by === 'owner' &&
      (approval.imageSha256 ?? approval.sha256) === image.sha256
  }
  const trialRecord = file.startsWith('uma-farm/work/outfit-reviews/')
  const matches = trialRecord
    ? list(manifest.trials).map(row).filter(trial => trial.actorId === style.actorId &&
      farmReviewVariant(trial.variantId) === style.variantId && trial.candidate &&
      matchesPin(row(trial.candidate)) && approved(trial))
    : list(manifest.fullBodyAssets).map(row).filter(asset => asset.id === style.assetId &&
      file.startsWith('uma-farm/roster/actors/' + style.actorId + '/') && asset.outfit === outfit &&
      file.replace(/manifest\.json$/, '') + asset.image === style.image.path && matchesPin(asset) && approved(asset))
  if (matches.length !== 1) throw new Error(style.variantId + ' needs an exact owner-approved style image.')
  return image
}

async function loadFlowerBedReference() {
  const lock = row(jsonFile(normalSourceFile(content, flowerBedLock)))
  const { path, width, height, sha256 } = row(lock.compositionReference)
  if (lock.schemaVersion !== 1 || lock.status !== 'locked' || lock.sceneId !== flowerBedScene ||
      lock.outfit !== outfit || lock.expression !== flowerBedExpression ||
      !rosterPng(path) || !integer(width) || !integer(height) || !hash(sha256)) {
    throw new Error('Invalid Garden Party flower-bed composition lock.')
  }
  const png = await inspectOutfitPng(normalSourceFile(content, path), flowerBedScene, sha256)
  if (png.width !== width || png.height !== height) {
    throw new Error('Garden Party flower-bed composition dimensions changed.')
  }
  return { path, width, height, sha256 }
}

const selectedPng = (actor: FranchiseBoardEntry, slot: 'spring' | typeof outfit) => approvedFarmWardrobePng(mounts, content, actor, slot)

function hasApprovedWardrobeOverride(
  member: FranchiseBoardEntry,
  wardrobe: NonNullable<Awaited<ReturnType<typeof selectedPng>>>,
  style: Style,
) {
  const read = (file: string) => row(jsonFile(normalSourceFile(content, file)))
  const { activeVersion } = read(join(member.folder, 'active-study.json'))
  if (typeof activeVersion !== 'string' || !/^v\d+$/.test(activeVersion)) return false
  const folder = join(member.folder, activeVersion)
  const asset = list(read(join(folder, 'manifest.json')).fullBodyAssets).map(row).find(look =>
    look.outfit === outfit && look.unitId === member.identity && look.id === wardrobe.assetId && look.sha256 === wardrobe.sha256,
  )
  if (!asset?.wardrobeOverride || typeof asset.approvalRecord !== 'string') return false
  const override = row(asset.wardrobeOverride)
  if (farmReviewVariant(override.variantId) !== style.variantId || override.donorActorId !== style.actorId) return false
  const approval = read(join(folder, asset.approvalRecord))
  return approval.status === 'approved' && approval.by === 'owner' && approval.actorId === member.identity &&
    approval.outfit === outfit && approval.assetId === wardrobe.assetId && farmReviewVariant(approval.variantId) === style.variantId &&
    approval.imageSha256 === wardrobe.sha256 && row(approval.wardrobeOverride).donorActorId === style.actorId
}

function print(value: unknown) { console.log(JSON.stringify(value, null, 2)) }

async function run() {
  const { values } = parseArgs({ options: {
    help: { type: 'boolean' }, check: { type: 'boolean' }, styles: { type: 'boolean' }, queue: { type: 'boolean' },
    'splash-queue': { type: 'boolean' },
    splash: { type: 'boolean' }, actor: { type: 'string' }, board: { type: 'string' }, tier: { type: 'string' }, dlc: { type: 'string' }, spot: { type: 'string' },
  } })
  if (values.help || Object.keys(values).length === 0) return console.log(usage)
  const { board, actor, tier, spot, check, styles, queue, 'splash-queue': splashQueue, splash } = values
  const dlc = values.dlc
  const selectedBand = selectAuthoringBand(tier, dlc)
  const modes = [check, styles, queue, splashQueue].filter(Boolean).length
  if ((board !== undefined && !farmReviewBoard(board)) || (selectedBand !== undefined && (check || styles)) ||
      (spot !== undefined && (!/^[1-9]\d*$/.test(spot) || !integer(Number(spot)))) ||
      modes > 1 || (modes > 0 && (actor !== undefined || spot !== undefined || splash)) ||
      (check && board) || ((check || styles) && selectedBand !== undefined) ||
      (actor !== undefined && (!identity(actor) || spot !== undefined)) || (splash && !actor) ||
      (!modes && !actor && !(board && selectedBand && spot))) throw new Error(usage)

  const { styles: approvedStyles, byAnchor, byVariant, fit, retired } = loadStyles()
  if (styles) {
    return print(await Promise.all(approvedStyles.filter(style => !board || style.board === farmReviewBoard(board)).map(async style => ({
      ...style, reference: await verifyStyle(style),
    }))))
  }

  const boards = franchiseGalleryBoards(mounts, farm, dlc !== undefined)
  if (!franchiseBoardIds.every(id => boards.some(board => farmReviewBoard(board.id) === farmReviewBoard(id)))) {
    throw new Error('Install the Farm Ranker boards before looking up Garden Party work.')
  }
  const placements = boards.flatMap(board => board.members.flatMap(member => {
    if (!member.identity || !integer(member.spot)) return []
    const anchor = byAnchor.get(`${farmReviewBoard(board.id)}/${member.identity}`)
    const variantId = anchor?.variantId ?? farmReviewVariant(variantFor(board.id, member.spot))!
    const retiredStyle = retired.has(variantId)
    return [{ member, rank: {
      board: board.id, tier: member.tier, spot: member.spot, actorId: member.identity, name: member.name,
      variantId, approvedAnchor: Boolean(anchor), ...(retiredStyle ? { retiredStyle } : {}), rankerRevision: board.revision,
    } }]
  })).sort((a, b) => a.rank.tier.localeCompare(b.rank.tier) || a.rank.spot - b.rank.spot)

  if (check) {
    const album = { matching: 0, metadataDifferences: [] as string[], unselected: [] as string[] }
    for (const style of approvedStyles) {
      const reference = await verifyStyle(style)
      const placement = placements.find(({ rank }) => farmReviewBoard(rank.board) === style.board && rank.actorId === style.actorId)
      const selection = placement && await selectedPng(placement.member, outfit)
      if (!selection) {
        album.unselected.push(style.variantId)
        continue
      }
      if (selection.approvedSha256 !== reference.sha256 || selection.fitSha256 !== fit.image.sha256) {
        throw new Error(style.variantId + ' differs from its approved album image or shared fit.')
      }
      if (selection.file !== reference.file || selection.assetId !== style.assetId ||
          farmReviewVariant(selection.variantId) !== style.variantId) {
        album.metadataDifferences.push(style.variantId)
      } else {
        album.matching++
      }
    }
    return print({ styleReferences: approvedStyles.length, approvedReviewPngs: approvedStyles.filter(style => style.review).length,
      approvedRecords: approvedStyles.filter(style => style.approvalRecord).length,
      retiredVariantIds: [...retired], referenceAlbums: album, fitVariantId })
  }

  const matches = placements.filter(({ rank }) => (!board || farmReviewBoard(rank.board) === farmReviewBoard(board)) && (!selectedBand || rank.tier === selectedBand) &&
    (!spot || rank.spot === Number(spot)) && (!actor || rank.actorId === actor))
  if (splashQueue) return print({
    sceneId: flowerBedScene, outfit, expression: flowerBedExpression,
    headOrientation: 'Face square to the overhead camera, with a level head and centered nose and chin.',
    gaze: 'Both eyes looking directly into the camera lens.',
    baseArtFile: `${outfit}.png`, splashArtFile: `${flowerBedScene}.png`,
    compositionReference: await loadFlowerBedReference(), characters: matches.map(({ rank }) => rank),
  })
  if (queue) return print(matches.map(({ rank }) => rank))
  if (matches.length !== 1) throw new Error('Expected one ranked character. Use --queue to find the actor ID, board, tier, and spot.')
  const { member, rank } = matches[0]!
  if (splash) {
    const wardrobe = await selectedPng(member, outfit)
    // A style may have left the design library after the finished outfit was published.
    if (wardrobe?.publishedSha256 && selectedFarmBase(wardrobe)) {
      const { retiredStyle, variantId, ...placement } = rank
      return print({ ...placement, variantId: wardrobe.variantId || null, wardrobe })
    }
    const selectedStyle = wardrobe && byVariant.get(farmReviewVariant(wardrobe.variantId) ?? '')
    if (!wardrobe || !selectedStyle || !wardrobe.assetId || !selectedFarmBase(wardrobe) ||
        !hash(wardrobe.fitSha256) || (selectedStyle.board !== farmReviewBoard(rank.board) && !hasApprovedWardrobeOverride(member, wardrobe, selectedStyle))) {
      throw new Error('This character needs an exact owner-approved Garden Party outfit registered in their album before splash authoring.')
    }
    return print({ ...rank, variantId: wardrobe.variantId, wardrobe })
  }
  const style = byVariant.get(farmReviewVariant(rank.variantId) ?? '')
  if (!style) throw new Error(rank.variantId + ' is retired. Select an approved Garden Party reference before authoring this design.')
  const [spring, dress, fitPlate] = await Promise.all([
    selectedPng(member, 'spring'), verifyStyle(style), verifyStyle(fit),
  ])
  print({ ...rank, status: spring ? 'Ready for outfit authoring' : 'Awaiting approved Spring', references: {
    spring: spring ?? null,
    dress: { variantId: style.variantId, actorId: style.actorId, label: style.label, ...dress },
    fit: { variantId: fit.variantId, actorId: fit.actorId, ...fitPlate },
  } })
}

run().catch(error => { console.error(error.message); process.exitCode = 1 })
