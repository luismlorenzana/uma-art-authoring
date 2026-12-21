import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, test } from 'node:test'
import { farmSplashReference, prepareBeach, renderBeachPrompt, verifyPreparedBeach } from './beach.mjs'
import { decodePortraitPNG } from '../albums/portrait-pixels.mjs'

const specPath = 'uma-farm/work/swimsuit/beach-spec.json'
const spec = { version: 1, outfit: 'swimsuit', expression: 'happy', moment: 'beach',
  intent: 'fresh-generation-from-approved-character-base', prompt: 'Invented beach scene for {{character}}. Use the RIGHT SIDE.' }
const specBytes = Buffer.from(JSON.stringify(spec))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const roots = []
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true }))) })
const put = async (file, value) => { await mkdir(dirname(file), { recursive: true }); await writeFile(file, typeof value === 'object' && !Buffer.isBuffer(value) ? JSON.stringify(value) : value) }

async function fixture() {
  const repo = await mkdtemp(join(tmpdir(), 'farm-beach-')); roots.push(repo)
  const key = 'rider-one', name = 'Rider One', character = join(repo, 'content/authoring/character-universes/farm-life/characters', key)
  const study = join(repo, 'content/authoring/splash-art/farm-life', key)
  // Small invented byte fixtures; no real character data or image pixels.
  const body = Buffer.from('invented swimsuit reference'), happy = Buffer.from('invented happy reference')
  await put(join(repo, 'content', specPath), specBytes)
  await put(join(character, 'active-study.json'), { character: name, activeVersion: 'v002', ownerApproved: true })
  await put(join(character, 'v001/swimsuit.png'), body)
  await put(join(character, 'v002/happy.png'), happy)
  const manifest = { characterNames: { [key]: name }, approval: { status: 'approved', by: 'owner' },
    fullBodyAssets: [{ character: name, outfit: 'swimsuit', image: '../v001/swimsuit.png', sha256: sha(body), approval: { status: 'approved', by: 'owner', imageSha256: sha(body) } }],
    assets: [{ character: key, outfit: 'swimsuit', outputs: [{ expression: 'happy', image: 'happy.png', sha256: sha(happy), ownerApproved: true }] }] }
  const manifestFile = join(character, 'v002/manifest.json')
  await put(manifestFile, manifest)
  const studyFile = join(study, 'study.json')
  await put(studyFile, { character: name, characterKey: key, scenes: [{ id: 'beach', selected: { revision: 'v001', approval: { status: 'approved' } } }] })
  await put(join(study, 'beach/v001/image.png'), 'invented previous approved scene')
  return { repo, key, name, character, study, studyFile, manifest, manifestFile }
}

test('prepares a fresh attempt from her two approved references across versions, without changing the approved selection', async () => {
  const f = await fixture(), before = await readFile(f.studyFile), inputs = await prepareBeach({ repo: f.repo, key: f.key, revision: 'v003' })
  assert.equal(inputs.intent, 'fresh-generation-from-approved-character-base')
  assert.deepEqual(inputs.references.map(r => r.path), ['content/authoring/character-universes/farm-life/characters/rider-one/v001/swimsuit.png', 'content/authoring/character-universes/farm-life/characters/rider-one/v002/happy.png'])
  assert.equal(inputs.sceneSpec.sha256, sha(specBytes))
  assert.equal(inputs.approval, null)
  assert.equal(inputs.selectedInApprovedAlbum, false)
  assert.deepEqual(await readFile(f.studyFile), before)
  const prompt = await readFile(join(f.study, 'beach/v003/prompt.txt'), 'utf8')
  assert.equal(prompt, renderBeachPrompt(spec, f.name))
  assert.equal(inputs.promptSha256, sha(prompt))
  assert.equal(inputs.sceneSpec.path, 'content/' + specPath)
})

test('uses canonical content outside the code checkout and verifies older paths without junctions', async () => {
  const f = await fixture()
  const content = await mkdtemp(join(tmpdir(), 'farm-beach-content-'))
  roots.push(content)
  await mkdir(join(content, 'uma-farm/work'), { recursive: true })
  await rename(join(f.repo, 'content/authoring/character-universes/farm-life'), join(content, 'uma-farm/roster'))
  await rename(dirname(f.study), join(content, 'uma-farm/work/splash-art'))
  await put(join(content, specPath), specBytes)
  const result = await prepareBeach({ repo: f.repo, contentRoot: content, key: f.key, revision: 'v003' })
  assert.equal(result.prompt, 'content/uma-farm/work/splash-art/rider-one/beach/v003/prompt.txt')
  assert.deepEqual(result.references.map(r => r.path), [
    'content/uma-farm/roster/characters/rider-one/v001/swimsuit.png',
    'content/uma-farm/roster/characters/rider-one/v002/happy.png',
  ])
  const old = 'content/authoring/character-universes/farm-life/characters/rider-one/v001/swimsuit.png'
  assert.equal(sha(await readFile(await farmSplashReference(content, old))), result.references[0].sha256)
  await assert.rejects(farmSplashReference(content, 'content/owner-only/record.png'), /Owner-only/)
})

test('never resets an existing attempt', async () => {
  const f = await fixture()
  await assert.rejects(prepareBeach({ repo: f.repo, key: f.key, revision: 'v001' }), { code: 'EEXIST' })
  assert.equal(await readFile(join(f.study, 'beach/v001/image.png'), 'utf8'), 'invented previous approved scene')
})

test('materializes the exact owner-approved Happy state from a compact dialogue album', async () => {
  const f = await fixture(), album = dirname(f.manifestFile)
  const neutral = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVR4nGP4cOfEfwAI6AOUBOJUkgAAAABJRU5ErkJggg==', 'base64')
  const layer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVR4nGOQs4lqAAACZQE1eq4TfgAAAABJRU5ErkJggg==', 'base64')
  const expected = Buffer.from([135, 140, 145, 255]), position = { x: 0, y: 0 }
  const state = { expression: 'happy', position, faceSha256: sha(layer), maskSha256: sha(layer), rgbaSha256: sha(expected), ownerApproved: true }
  const outfit = { character: f.key, outfit: 'swimsuit', position, base: 'base.png', baseSha256: sha(neutral), rgbaSha256: sha(Buffer.from([240, 220, 200, 255])), neutralOwnerApproved: true, outputs: [state] }
  delete f.manifest.approval
  f.manifest.dialogueApproval = 'dialogue-approval.json'
  f.manifest.assets = [outfit]
  f.manifest.faces = [{ character: f.key, expression: 'happy', file: 'face.png', sha256: sha(layer), maskSha256: sha(layer), ownerApproved: true }]
  await put(join(f.character, 'active-study.json'), { character: f.name, activeVersion: 'v002', ownerApproved: true, dialogue: { approved: true } })
  await put(join(album, 'base.png'), neutral)
  await put(join(album, 'face.png'), layer)
  const approval = { character: f.key, by: 'owner', status: 'approved', outfits: [{ outfit: 'swimsuit', baseSha256: sha(neutral), states: [state] }] }
  await put(join(album, 'dialogue-approval.json'), approval)
  await put(f.manifestFile, f.manifest)
  const before = await readFile(f.manifestFile)
  const inputs = await prepareBeach({ repo: f.repo, key: f.key, revision: 'v003' })
  const portrait = await readFile(join(f.study, 'beach/v003/happy-swimsuit.png'))
  assert.equal(inputs.references.length, 2)
  assert.equal(inputs.references[1].sha256, sha(portrait))
  assert.deepEqual(Buffer.from((await decodePortraitPNG(portrait)).data), expected)
  assert.deepEqual(await readFile(f.manifestFile), before)
  approval.outfits[0].states[0].rgbaSha256 = sha(neutral)
  await put(join(album, 'dialogue-approval.json'), approval)
  await assert.rejects(prepareBeach({ repo: f.repo, key: f.key, revision: 'v004' }))
  await assert.rejects(readFile(join(f.study, 'beach/v004/prompt.txt')), { code: 'ENOENT' })
})

for (const [label, mutate] of [
  ['an unapproved bikini', m => { m.fullBodyAssets[0].approval.status = 'candidate' }],
  ['an unapproved expression', m => { m.assets[0].outputs[0].ownerApproved = false }],
  ['another character identity', m => { m.characterNames['rider-one'] = 'Rider Two' }],
  ['another character’s expression', m => { m.assets[0].character = 'rider-two' }],
  ['a changed source hash', m => { m.fullBodyAssets[0].sha256 = m.fullBodyAssets[0].approval.imageSha256 = 'a'.repeat(64) }],
]) test('refuses ' + label, async () => {
  const f = await fixture(); mutate(f.manifest); await put(f.manifestFile, f.manifest)
  await assert.rejects(prepareBeach({ repo: f.repo, key: f.key, revision: 'v003' }))
  await assert.rejects(readFile(join(f.study, 'beach/v003/prompt.txt')), { code: 'ENOENT' })
})

test('refuses a reference outside her folder, including a symlink to a previous scene', async () => {
  const f = await fixture()
  await symlink(join(f.study, 'beach/v001'), join(f.character, 'v002/linked'), process.platform === 'win32' ? 'junction' : 'dir')
  f.manifest.assets[0].outputs[0].image = 'linked/image.png'
  await put(f.manifestFile, f.manifest)
  await assert.rejects(prepareBeach({ repo: f.repo, key: f.key, revision: 'v003' }), /Path leaves/)
})

test('prepared generations must retain the locked prompt, spec, intent and exactly the two actual input records', async () => {
  const f = await fixture(), inputs = await prepareBeach({ repo: f.repo, key: f.key, revision: 'v003' })
  const folder = join(f.study, 'beach/v003'), prompt = await readFile(join(folder, 'prompt.txt'), 'utf8')
  const record = { sceneSpec: inputs.sceneSpec, intent: inputs.intent, promptSha256: inputs.promptSha256, references: inputs.references }
  await verifyPreparedBeach({ repo: f.repo, folder, prompt, record })
  const legacy = { ...inputs, sceneSpec: { ...inputs.sceneSpec, path: 'docs/authoring/farm-life-splash-art/beach-spec.json' } }
  await put(join(folder, 'inputs.json'), legacy)
  await verifyPreparedBeach({ repo: f.repo, folder, prompt, record: { ...record, sceneSpec: legacy.sceneSpec } })
  await put(join(folder, 'inputs.json'), inputs)
  await assert.rejects(verifyPreparedBeach({ repo: f.repo, folder, prompt: prompt.replace('RIGHT SIDE', 'LEFT SIDE'), record }), /prompt differs/)
  await assert.rejects(verifyPreparedBeach({ repo: f.repo, folder, prompt, record: { ...record, intent: 'edit-existing-scene' } }), /fresh generation/)
  await assert.rejects(verifyPreparedBeach({ repo: f.repo, folder, prompt, record: { ...record, sceneSpec: undefined } }), /sceneSpec/)
  await assert.rejects(verifyPreparedBeach({ repo: f.repo, folder, prompt, record: { ...record, references: [...record.references, { path: 'old-beach.png' }] } }), /Actual generation inputs/)
})

test('legacy approved scene provenance is still checkable without retroactively claiming the new spec', async () => {
  const f = await fixture()
  await verifyPreparedBeach({ repo: f.repo, folder: join(f.study, 'beach/v001'), record: {}, prompt: 'old exact prompt' })
})
