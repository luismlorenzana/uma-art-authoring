import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { content } from '../paths.mjs'
import { farmExpressions } from '../src/farm-expression-plan.ts'
import { pngSize, sha256 } from '../src/lib.ts'
import { contentDestination, normalSourceFile } from '../src/private-art.ts'
import { roleCastFolder } from '../src/workspace-layout.mjs'
import { albumIndexPath, normalizeAlbumIndex, isLieutenantAlbum, isSafeAlbumFolder, safeAlbumId } from '../src/ranker-album-data.ts'
import { decodePortraitPNG, composePortraitRGBA } from '../albums/portrait-pixels.mjs'

const roster = 'uma-cyberpunk/roster'
const usage = 'Existing dialogue inventory utility. node --import tsx tools/cyberpunk-expressions.mjs plan|check --board <board> --actor <Ranker ID> [--looks <numbers>] [--manifest <file>] [--approved] [--out <new-content-file>]'
const standard = [
  ['Outdoors', farmExpressions],
  ['Biker', ['neutral', 'happy', 'determined', 'guarded', 'defiant', 'relieved']],
  ['Pilot Suit', ['neutral', 'determined', 'angry', 'relieved', 'stern', 'guarded', 'defiant']],
  ['Pajamas', ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'tender', 'loving', 'tearful-joy']],
  ['Body Armor', ['neutral', 'determined', 'angry', 'relieved', 'stern', 'guarded', 'defiant', 'startled', 'distant']],
  null,
  ['Summer Outdoors', farmExpressions],
  ['Fall Outdoors', farmExpressions],
  ['Winter Outdoors', farmExpressions],
]
const slashed = path => path.replaceAll('\\', '/')
const local = path => normalSourceFile(content, path)
const read = path => JSON.parse(readFileSync(local(path), 'utf8').replace(/^\uFEFF/, ''))
const expect = (condition, message) => { if (!condition) throw Error(message) }
const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)

function pinnedPNG(file, expected, label) {
  const bytes = readFileSync(local(file))
  expect(hash(expected) && sha256(bytes) === expected, `${label}: PNG hash mismatch`)
  expect(pngSize(bytes), `${label}: invalid PNG`)
  return bytes
}

function plan(board, identity, numbers) {
  const index = normalizeAlbumIndex(read(albumIndexPath(join(content, roster))))
  const matches = index.franchiseBoards?.find(candidate => candidate.id === board)?.members.filter(member => member.identity === identity)
  expect(matches?.length === 1, `Expected one Ranker match for ${board}/${identity}`)
  const [actor] = matches
  const standardWardrobe = actor.album === 'characters' || actor.album === 'franchise'
  const boss = actor.album === 'bosses'
  expect((standardWardrobe || boss || isLieutenantAlbum(actor.album)) && isSafeAlbumFolder(actor.folder, actor.album, undefined, roleCastFolder('cyberpunk')) && safeAlbumId(actor.key), 'Invalid Cyberpunk roster role or folder')
  const collection = roster + '/' + (standardWardrobe ? 'approved' : roleCastFolder('cyberpunk') + (boss ? '/approved' : '/lieutenants/approved'))
  const wardrobe = read(join(content, collection, 'manifest.json'))
  const assets = wardrobe.assets.filter(asset => asset.unitId === identity || (actor.album === 'characters' && !asset.unitId && asset.characterKey === actor.key))
  const outfits = numbers.map(number => {
    const [label, expressions] = standard[number - 1]
    const matches = assets.filter(asset => asset.baseArtNumber === number)
    if (!matches.length) return { number, label, expressions, source: null }
    expect(matches.length === 1, `More than one wardrobe selection for Base Art ${number}`)
    const [asset] = matches
    if (asset.approval?.status !== 'approved' || asset.approval.by !== 'owner' || !hash(asset.sha256) || asset.approval.sha256 !== asset.sha256) {
      return { number, label, expressions, source: null }
    }
    const outfit = standardWardrobe ? asset.outfit : asset.look
    expect(safeAlbumId(outfit) && safeAlbumId(asset.id), `Base Art ${number} has no stable outfit or asset key`)
    const image = slashed(join(collection, asset.image))
    const imageFile = local(join(content, image))
    const collectionPath = dirname(local(join(content, collection, 'manifest.json')))
    const imageRelative = relative(collectionPath, imageFile)
    expect(!imageRelative.startsWith('..') && resolve(collectionPath, imageRelative) === imageFile, `Base Art ${number} leaves its approval collection`)
    const dimensions = pngSize(pinnedPNG(imageFile, asset.sha256, label))
    expect(dimensions.width === asset.width && dimensions.height === asset.height, `${label}: incorrect recorded dimensions`)
    return { number, label, outfit, expressions, source: { assetId: asset.id, image, sha256: asset.sha256, ...dimensions } }
  })
  expect(new Set(outfits.filter(row => row.source).map(row => row.outfit)).size === outfits.filter(row => row.source).length, 'Two numbered selections use the same outfit key')
  return { schemaVersion: 1, kind: 'cyberpunk-expression-review-plan', scope: 'proposed', approvalGranted: false,
    actor: { identity, board, key: actor.key, folder: roster + '/' + actor.folder, album: actor.album },
    gallery: `/character-art/uma-cyberpunk/${board}/${identity}/expressions`, wardrobeManifest: collection + '/manifest.json',
    baseSize: { width: 525, height: 700 }, faceSize: { width: 224, height: 224 },
    reviewStates: outfits.reduce((count, row) => count + row.expressions.length, 0), outfits }
}

async function verify(studyFile, planned, approved) {
  const manifest = read(studyFile)
  expect(manifest.actorId === planned.actor.identity, 'Study must name this stable Ranker ID')
  if (approved) expect(manifest.approval?.status === 'approved' && manifest.approval.by === 'owner', 'Study has no recorded owner approval')
  const piece = async (file, digest, label) => decodePortraitPNG(pinnedPNG(resolve(dirname(studyFile), file), digest, label))
  let checkedStates = 0
  for (const { label, outfit, source, expressions } of planned.outfits) {
    expect(source, `${label}: numbered owner-approved Base Art is pending`)
    const bases = manifest.assets.filter(asset => asset.outfit === outfit && asset.character === planned.actor.key)
    expect(bases.length === 1, `${label}: expected one neutral base`)
    const [base] = bases
    expect(base.sourceAssetId === source.assetId && base.sourceSha256 === source.sha256, `${label}: neutral uses a stale wardrobe selection`)
    if (approved) expect(base.neutralOwnerApproved === true, `${label}: neutral approval pending`)
    const master = await decodePortraitPNG(pinnedPNG(join(content, source.image), source.sha256, label))
    const neutral = await piece(base.base, base.baseSha256, label)
    const crop = base.crop
    expect(neutral.width === 525 && neutral.height === 700 && crop?.width === neutral.width && crop.height === neutral.height &&
      Number.isInteger(crop.x) && Number.isInteger(crop.y) && crop.x >= 0 && crop.y >= 0 &&
      crop.x + crop.width <= master.width && crop.y + crop.height <= master.height, `${label}: invalid literal 525×700 crop`)
    const masterPixels = Buffer.from(master.data.buffer)
    const neutralPixels = Buffer.from(neutral.data.buffer)
    const cropMatches = Array.from({ length: crop.height }, (_, y) => {
      const start = ((crop.y + y) * master.width + crop.x) * 4
      const target = y * crop.width * 4
      return masterPixels.subarray(start, start + crop.width * 4).equals(neutralPixels.subarray(target, target + crop.width * 4))
    }).every(Boolean)
    expect(cropMatches, `${label}: neutral pixels differ from approved crop`)
    checkedStates++
    const outputs = base.outputs ?? []
    const states = new Map(outputs.map(output => [output.expression, output]))
    expect(states.size === outputs.length && !states.has('neutral'), `${label}: duplicate or invalid expression output`)
    for (const expression of new Set([...expressions.slice(1), ...states.keys()])) {
      const diagnostic = `${label}/${expression}`
      const output = states.get(expression)
      expect(output, `${diagnostic}: missing from the review`)
      if (approved) expect(output.ownerApproved === true, `${diagnostic}: owner approval pending`)
      const matching = manifest.faces.filter(face => face.character === planned.actor.key && face.expression === expression)
      const scoped = matching.filter(face => face.outfitScope?.includes(outfit))
      const faces = scoped.length ? scoped : matching.filter(face => face.outfitScope === undefined)
      expect(faces.length === 1 && faces[0].sha256 === output.faceSha256, `${diagnostic}: missing or ambiguous face pin`)
      const [record] = faces
      if (output.face) expect(local(resolve(dirname(studyFile), output.face)) === local(resolve(dirname(studyFile), record.file)),
        `${diagnostic}: preview points to a different face layer`)
      const layer = await piece(record.file, record.sha256, diagnostic)
      const mask = await piece(record.mask, record.maskSha256, diagnostic + ' mask')
      expect(layer.width === 224 && layer.height === 224 && mask.width === layer.width && mask.height === layer.height, `${diagnostic}: use a native 224×224 face and mask`)
      // Authoring masks can be grayscale RGB or white with matching transparency.
      const alpha = layer.data.filter((_, i) => i % 4 === 3)
      const maskMatches = alpha.every((a, pixel) => {
        const i = pixel * 4
        return mask.data[i] === a && mask.data[i + 1] === a && mask.data[i + 2] === a && mask.data[i + 3] === 255
      }) || alpha.every((a, pixel) => a === mask.data[pixel * 4 + 3])
      expect(maskMatches && alpha.includes(0) && alpha.includes(255), `${diagnostic}: face alpha differs from saved mask or lacks an opaque interior and transparent exterior`)
      const position = output.position ?? base.position
      expect(position?.x === base.position?.x && position?.y === base.position?.y &&
        (output.scale ?? 1) === 1 && (output.rotation ?? 0) === 0, `${diagnostic}: use one integer placement per outfit`)
      const composed = composePortraitRGBA(neutral, layer, position)
      expect(sha256(composed) === output.rgbaSha256, `${diagnostic}: recomposed RGBA hash differs`)
      if (output.image) {
        const reviewed = await piece(output.image, output.sha256, diagnostic + ' preview')
        expect(reviewed.width === neutral.width && reviewed.height === neutral.height && sha256(reviewed.data) === output.rgbaSha256,
          `${diagnostic}: saved preview differs from recomposition`)
      }
      checkedStates++
    }
  }
  return { checkedStates, ownerApprovalChecked: approved }
}

try {
  const [command, ...args] = process.argv.slice(2)
  if (!command || command === '--help') { console.log(usage); process.exit(0) }
  const { values } = parseArgs({ args, options: { board: { type: 'string' }, actor: { type: 'string' }, looks: { type: 'string' },
    manifest: { type: 'string' }, approved: { type: 'boolean' }, out: { type: 'string' } } })
  expect(['plan', 'check'].includes(command) && safeAlbumId(values.board) && safeAlbumId(values.actor), usage)
  expect(command === 'check' ? values.manifest && !values.out : !values.manifest && !values.approved, usage)
  const looks = values.looks ?? '1,2,3,4,5'
  expect(/^[1-5789](?:,[1-5789])*$/.test(looks), 'Choose Base Art numbers 1–5 or 7–9 separated by commas')
  const planned = plan(values.board, values.actor, [...new Set(looks.split(',').map(Number))].sort((a, b) => a - b))
  const result = command === 'check' ? await verify(resolve(values.manifest), planned, Boolean(values.approved)) : planned
  const encoded = JSON.stringify(result, null, 2) + '\n'
  if (values.out) {
    const destination = contentDestination(content, resolve(values.out))
    mkdirSync(dirname(destination), { recursive: true })
    writeFileSync(destination, encoded, { flag: 'wx' })
  } else process.stdout.write(encoded)
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
