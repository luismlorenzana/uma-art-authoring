import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { authoring, content, platform } from '../paths.mjs'
import { digest } from '../src/private-art.ts'
import { derivedRetirementIndex, parseDerivedRetirements } from '../src/derived-retirements.ts'
import { planQuestPublication } from '../src/quest-publication.ts'

const flags = process.argv.slice(2).filter(flag => flag !== '--')
if (flags.length > 1 || flags.some(flag => flag !== '--dry-run' && flag !== '--verify')) throw new Error('Use --dry-run, --verify, or no flag to publish')
const dryRun = flags.includes('--dry-run'), verifyOnly = flags.includes('--verify')
const { bucketURL, cloudClient, mapLimit, query } = await import(pathToFileURL(resolve(platform, 'scripts/storage/cloud.mjs')))
const cloud = cloudClient(), bucket = 'uma-platform-content'
const object = path => bucketURL(bucket) + '/o/' + encodeURIComponent(path)
const read = (key, generation) => cloud(query(object(key), { alt: 'media', ...(generation ? { ifGenerationMatch: generation } : {}) }), { binary: true })
const meta = key => cloud(query(object(key), { fields: 'generation,size' })).catch(error => {
  if (error.status === 404) return null
  throw error
})

const archive = 'art/universes/high-fantasy/index.json'
const original = await meta(archive)
// An existing retirement inventory rules out its hashes. It never supplies current media.
const retiredHashes = new Set()
if (original) {
  const retired = JSON.parse(Buffer.from(await read(archive, original.generation)))
  if (retired.kind !== 'universe-art' || retired.universe !== 'high-fantasy' || !Array.isArray(retired.looks)) {
    throw new Error('Invalid retired Quest archive index')
  }
  for (const look of retired.looks) {
    if (!/^images\/[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.png$/.test(look.path) || !/^[a-f0-9]{64}$/.test(look.sha256)) {
      throw new Error('Retired Quest index contains an invalid path')
    }
    retiredHashes.add(look.sha256)
  }
}

const withdrawal = 'character-art/uma-quest/' + derivedRetirementIndex
const withdrawalPin = await meta(withdrawal)
const withdrawn = parseDerivedRetirements(withdrawalPin ? Buffer.from(await read(withdrawal, withdrawalPin.generation)).toString('utf8') : null, 'high-fantasy')
const rankerKey = 'ranker/plan.json'
const rankerPin = await meta(rankerKey)
if (!rankerPin) throw new Error('The published Ranker export is missing')
const canon = JSON.parse(Buffer.from(await read(rankerKey, rankerPin.generation))).rankerCanon
const official = canon?.officialRoster
if (!Number.isSafeInteger(canon?.revision) || !Array.isArray(official) ||
    official.map(board => board.id).join('/') !== 'uma/gen/hsr/wuwa/zzz' ||
    official.some(board => board.tiers.map(band => band.tier).join('/') !== 'T1/T2/T3/T4')) {
  throw new Error('Use the current Ranker official roster to publish Quest art')
}
const officialIds = new Set(official.flatMap(board => board.tiers.flatMap(band => band.slots.map(slot => slot.pick?.identity))))
if (officialIds.size !== 200 || officialIds.has(undefined)) throw new Error('The official Quest roster must have 200 actors')
const assertRanker = async () => {
  if ((await meta(rankerKey))?.generation !== rankerPin.generation) throw new Error('Ranker changed during Quest publication')
}
const installed = resolve(content, 'uma-quest/roster')
const installedRoster = existsSync(resolve(installed, 'ranker/character-index.json')) ? installed : undefined
const plan = await planQuestPublication(authoring, withdrawn, { officialIds, rankerRevision: canon.revision, installedRoster })
await assertRanker()
if (((await meta(withdrawal))?.generation ?? null) !== (withdrawalPin?.generation ?? null)) {
  throw new Error('The Quest art retirement index changed. Review the current selection before publishing.')
}
for (const data of plan.catalogs.values()) {
  if (data.assets.some(asset => retiredHashes.has(asset.sha256))) throw new Error('Current Quest approvals overlap the retired archive')
}
console.log(JSON.stringify({ albums: plan.catalogs.size, files: plan.media.size, ...plan.counts, retired: retiredHashes.size, dryRun, verifyOnly }))
if (!dryRun) {
  const safe = /^character-art\/uma-quest\/(?:uma|human|elf|devil|angel)\/(?:base-art|expressions|splash-art|sprites)\/(?:index\.json|images\/[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.png)$/
  const put = async (key, data, contentType, generation) => {
    if (!safe.test(key)) throw new Error('Publishing path leaves the canonical Quest art library')
    const url = query(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o`, {
      uploadType: 'media', name: key, ifGenerationMatch: generation,
    })
    await cloud(url, { method: 'POST', body: data, contentType })
  }
  const validate = async (key, data, contentType) => {
    const current = await meta(key)
    const expected = digest(data)
    if (current && digest(await read(key, current.generation)) === expected) return
    if (verifyOnly || (current && contentType === 'image/png')) throw new Error('A canonical Quest object is missing or differs from its approval')
    await put(key, data, contentType, current?.generation ?? '0').catch(error => {
      if (error.status !== 412 || contentType !== 'image/png') throw error
    })
    if (digest(await read(key)) !== expected) throw new Error('Canonical Quest object failed readback')
  }
  await mapLimit([...plan.media], 10, ([path, data]) => validate('character-art/' + path, data, 'image/png'))
  plan.assertCurrent()
  await assertRanker()
  for (const [path, catalog] of plan.catalogs) {
    await validate('character-art/' + path, Buffer.from(JSON.stringify(catalog) + '\n'), 'application/json')
  }
  if (((await meta(archive))?.generation ?? null) !== (original?.generation ?? null)) {
    throw new Error('The retired Quest index changed; recheck the approved catalog.')
  }
  console.log('Verified ' + plan.media.size + ' Quest images and ' + plan.catalogs.size + ' current indexes in the signed-in Platform bucket.')
}
