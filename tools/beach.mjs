// The locked Farm Life beach prompt. Preparation reads approved character art and
// writes a new private attempt; it never generates art or changes a selection.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import { composePortraitRGBA, decodePortraitPNG } from '../albums/portrait-pixels.mjs'
import { farmSplashWorkspace } from '../src/workspace-layout.mjs'

const specPath = 'content/uma-farm/work/swimsuit/beach-spec.json'
const legacySpecPath = 'docs/authoring/farm-life-splash-art/beach-spec.json'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const json = async file => JSON.parse(await readFile(file, 'utf8'))
const encode = value => JSON.stringify(value, null, 2) + '\n'
const slashes = value => value.split(sep).join('/')
const ownerOnly = path => path.split(/[\\/]/).some(part =>
  /^(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|personal-studio|secrets)$/i.test(part) ||
  /\.private\./i.test(part))

async function contained(parent, file) {
  assert(!ownerOnly(parent) && !ownerOnly(file), 'Owner-only paths are outside the splash workflow')
  const base = await realpath(parent), target = await realpath(file), rel = relative(base, target)
  assert(!ownerOnly(base) && !ownerOnly(target), 'Owner-only paths are outside the splash workflow')
  assert(rel && !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep), 'Path leaves character/study folder: ' + file)
  return target
}

export async function farmSplashReference(content, recorded) {
  assert(typeof recorded === 'string' && recorded.startsWith('content/') &&
    !/[\\:\0]/.test(recorded) && !recorded.split('/').some(part => !part || part === '.' || part === '..'),
  'Reference paths must be repository-relative under content/')
  const { roster, studies } = farmSplashWorkspace(content)
  const relativeFile = recorded.slice('content/'.length)
  for (const [prefix, root] of [
    ['authoring/character-universes/farm-life/', roster],
    ['authoring/splash-art/farm-life/', studies],
  ]) {
    if (relativeFile.startsWith(prefix)) {
      return contained(content, await contained(root, join(root, relativeFile.slice(prefix.length))))
    }
  }
  return contained(content, resolve(content, relativeFile))
}

async function beachSpec(content, recordedPath = specPath) {
  assert(recordedPath === specPath || recordedPath === legacySpecPath, 'Unknown beach spec path')
  const bytes = await readFile(await farmSplashReference(content, specPath))
  const spec = JSON.parse(bytes)
  return { spec, pin: { path: recordedPath, version: spec.version, sha256: sha(bytes) } }
}

export const renderBeachPrompt = (spec, character) => spec.prompt.replaceAll('{{character}}', () => character)

function encodeRGBA(width, height, rgba) {
  const chunk = (type, data) => {
    const bytes = Buffer.concat([Buffer.from(type), data])
    const output = Buffer.alloc(bytes.length + 8)
    output.writeUInt32BE(data.length)
    bytes.copy(output, 4)
    output.writeUInt32BE(crc32(bytes), output.length - 4)
    return output
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  const stride = width * 4
  const rows = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) rows.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

async function compactHappy({ characterDir, base, active, manifest, outfit, happy, key }) {
  assert(active.dialogue?.approved === true && outfit.neutralOwnerApproved === true, 'Missing approved dialogue base')
  const approval = await json(await contained(characterDir, resolve(base, manifest.dialogueApproval)))
  assert(approval.status === 'approved' && approval.by === 'owner' && approval.character === key, 'Dialogue approval differs')
  const selected = approval.outfits.find(look => look.outfit === 'swimsuit')
  const state = selected?.states.find(x => x.expression === 'happy')
  const face = manifest.faces.find(x => x.character === key && x.expression === 'happy')
  assert(state, 'Missing exact Happy state approval')
  assert(face?.ownerApproved === true, 'Missing approved Happy layer')
  assert.equal(selected.baseSha256, outfit.baseSha256)
  assert.equal(state.rgbaSha256, happy.rgbaSha256)
  assert.equal(state.faceSha256, face.sha256)
  assert.equal(state.maskSha256, face.maskSha256)
  assert.equal(happy.faceSha256, face.sha256)
  assert.equal(happy.maskSha256, face.maskSha256)
  assert.deepEqual(happy.position, state.position)
  assert.deepEqual(happy.position, outfit.position)
  const png = async (file, expected) => {
    const bytes = await readFile(await contained(characterDir, resolve(base, file)))
    assert.equal(sha(bytes), expected, 'Approved portrait piece changed: ' + file)
    return decodePortraitPNG(bytes)
  }
  const neutral = await png(outfit.base, outfit.baseSha256)
  assert.equal(sha(neutral.data), outfit.rgbaSha256)
  const layer = await png(face.file, face.sha256)
  const rgba = composePortraitRGBA(neutral, layer, happy.position)
  assert.equal(sha(rgba), happy.rgbaSha256, 'Approved Happy state pixels differ')
  return encodeRGBA(neutral.width, neutral.height, rgba)
}

export async function prepareBeach({ repo, contentRoot = join(repo, 'content'), key, revision }) {
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key), 'Expected a lowercase character key')
  assert(/^v\d{3,}$/.test(revision ?? ''), 'Expected a new revision such as v003')
  const content = await realpath(contentRoot)
  const { roster, studies } = farmSplashWorkspace(content)
  const contentPath = file => 'content/' + slashes(relative(content, file))
  const dir = await contained(content, await contained(studies, join(studies, key)))
  const study = await json(join(dir, 'study.json'))
  assert(study.characterKey === key && study.scenes.some(s => s.id === 'beach'), 'Missing character beach study')
  const characterDir = await contained(content, await contained(roster, join(roster, 'characters', key)))
  const active = await json(join(characterDir, 'active-study.json'))
  assert(active.ownerApproved === true && active.character === study.character, 'Use this character’s approved active collection')
  assert(/^v\d{3,}$/.test(active.activeVersion ?? ''), 'Missing active version')
  const manifestFile = await contained(characterDir, resolve(characterDir, active.manifest ?? active.activeVersion + '/manifest.json'))
  const manifest = await json(manifestFile), base = dirname(manifestFile)
  assert(manifest.characterNames?.[key] === study.character, 'Character identity differs')
  const body = manifest.fullBodyAssets?.find(a => a.outfit === 'swimsuit' && a.character === study.character)
  const outfit = manifest.assets?.find(a => a.outfit === 'swimsuit' && a.character === key)
  const happy = outfit?.outputs?.find(a => a.expression === 'happy')
  assert(body?.character === study.character && body.approval?.status === 'approved' && body.approval.by === 'owner' && body.approval.imageSha256 === body.sha256, 'Missing exact-image approved swimsuit base')
  assert(happy?.ownerApproved === true, 'Missing owner-approved Happy swimsuit portrait')
  const reference = async (asset, role) => {
    const file = await contained(characterDir, resolve(base, asset.image)), hash = sha(await readFile(file))
    assert.equal(hash, asset.sha256, 'Approved reference hash changed: ' + asset.image)
    return { role, path: contentPath(file), sha256: hash }
  }
  const references = [await reference(body, 'Primary approved full-body swimsuit: own identity, adult proportions, exact outfit and markings')]
  const happyRole = 'Same-character approved Happy swimsuit portrait: face and expression'
  const folder = join(dir, 'beach', revision)
  let portrait
  if (typeof happy.image === 'string') {
    assert(manifest.approval?.status === 'approved' && manifest.approval.by === 'owner', 'Collection approval differs')
    references.push(await reference(happy, happyRole))
  } else {
    portrait = await compactHappy({ characterDir, base, active, manifest, outfit, happy, key })
    references.push({ role: happyRole, path: contentPath(join(folder, 'happy-swimsuit.png')), sha256: sha(portrait) })
  }
  const { spec, pin } = await beachSpec(content)
  const prompt = renderBeachPrompt(spec, study.character)
  const inputs = { id: 'beach', revision, character: study.character, characterKey: key, outfit: spec.outfit, expression: spec.expression, moment: spec.moment, intent: spec.intent,
    sceneSpec: pin,
    prompt: contentPath(join(folder, 'prompt.txt')), promptSha256: sha(prompt), references,
    approval: null, selectedInApprovedAlbum: false }
  const sceneDir = join(dir, 'beach')
  await mkdir(sceneDir, { recursive: true })
  await contained(dir, sceneDir)
  await mkdir(folder) // Never overwrite a candidate, approval, or prior attempt.
  if (portrait) await writeFile(join(folder, 'happy-swimsuit.png'), portrait, { flag: 'wx' })
  await writeFile(join(folder, 'prompt.txt'), prompt, { flag: 'wx' })
  await writeFile(join(folder, 'inputs.json'), encode(inputs), { flag: 'wx' })
  return inputs
}

// Legacy approved scenes keep their provenance. Prepared attempts must retain the
// exact locked prompt and both actual input records when a generated image is selected.
export async function verifyPreparedBeach({ repo, contentRoot = join(repo, 'content'), folder, record, prompt }) {
  let inputs
  try { inputs = await json(join(folder, 'inputs.json')) }
  catch (error) { if (error.code === 'ENOENT') return; throw error }
  if (!inputs.sceneSpec) return
  const { spec, pin: expected } = await beachSpec(contentRoot, inputs.sceneSpec.path)
  assert.deepEqual(inputs.sceneSpec, expected, 'Prepared beach spec changed')
  assert.deepEqual(record.sceneSpec, expected, 'Copy the prepared sceneSpec into the generation record')
  assert.equal(record.intent, spec.intent, 'Beach must be a fresh generation from character references')
  assert.equal(prompt, renderBeachPrompt(spec, inputs.character), 'Prepared beach prompt differs from the locked spec')
  assert.equal(sha(prompt), inputs.promptSha256, 'Prepared beach prompt hash changed')
  assert.equal(record.promptSha256, inputs.promptSha256, 'Generation prompt hash differs')
  assert.equal(inputs.references.length, 2, 'Use only the approved swimsuit and Happy portrait')
  assert.deepEqual(record.references, inputs.references, 'Actual generation inputs differ from the prepared character references')
}
