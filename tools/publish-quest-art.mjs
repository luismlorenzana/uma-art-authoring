import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { authoring, platform } from '../paths.mjs'
import { digest } from '../src/private-art.ts'
import { planQuestPublication } from '../src/quest-publication.ts'

const flags = process.argv.slice(2).filter(flag => flag !== '--')
if (flags.length > 1 || flags.some(flag => flag !== '--dry-run' && flag !== '--verify')) throw new Error('Use --dry-run, --verify, or no flag to publish')
const dryRun = flags.includes('--dry-run'), verifyOnly = flags.includes('--verify')
const boardPublisher = resolve(platform, 'scripts/publish-franchise-art.mjs')
if (!dryRun && !verifyOnly && !existsSync(boardPublisher)) throw new Error('Update Uma Platform before publishing Quest franchise catalogs.')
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
if (!original) throw new Error('The retired Quest index could not be verified')
const retiredBytes = await read(archive, original.generation)
const retired = JSON.parse(Buffer.from(retiredBytes))
if (retired.kind !== 'universe-art' || retired.universe !== 'high-fantasy' || !Array.isArray(retired.looks)) {
  throw new Error('Invalid retired Quest archive index')
}
const holds = await mapLimit(retired.looks, 8, async look => {
  if (!/^images\/[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.png$/.test(look.path) || !/^[a-f0-9]{64}$/.test(look.sha256)) {
    throw new Error('Retired Quest index contains an invalid path')
  }
  const key = 'art/universes/high-fantasy/' + look.path, state = await meta(key)
  if (!state || Number(state.size) !== look.bytes) throw new Error('A retired Quest file could not be verified')
  return { key, generation: state.generation }
})

const plan = await planQuestPublication(authoring)
const retiredHashes = new Set(retired.looks.map(look => look.sha256))
for (const data of plan.catalogs.values()) {
  if (data.assets.some(asset => retiredHashes.has(asset.sha256))) throw new Error('Current Quest approvals overlap the retired archive')
}
console.log(JSON.stringify({ albums: plan.catalogs.size, files: plan.media.size, ...plan.counts, retired: holds.length, dryRun, verifyOnly }))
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
  for (const [path, catalog] of plan.catalogs) {
    await validate('character-art/' + path, Buffer.from(JSON.stringify(catalog) + '\n'), 'application/json')
  }
  if (digest(await read(archive, original.generation)) !== digest(retiredBytes)) throw new Error('The retired Quest index changed')
  await mapLimit(holds, 8, async entry => {
    if ((await meta(entry.key))?.generation !== entry.generation) throw new Error('A retired Quest file changed')
  })
  console.log(`Verified ${plan.media.size} Quest images and ${plan.catalogs.size} current indexes in the signed-in Platform bucket. The ${holds.length} archived files retain their original generations.`)
  if (!verifyOnly) {
    const result = spawnSync(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', boardPublisher, 'uma-quest'],
      { cwd: platform, stdio: 'inherit' })
    if (result.error) throw result.error
    if (result.status !== 0) throw new Error('Quest art is published. Retry the franchise board catalog refresh from Platform.')
  }
}
