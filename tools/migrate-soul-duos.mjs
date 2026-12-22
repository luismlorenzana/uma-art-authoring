import { createHash } from 'node:crypto'
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rmdir, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const pairKey = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const soulId = /^soul-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const json = bytes => JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n')

export function canonDuoRoster(previous, migrated, official) {
  const bySource = new Map(), cards = new Map()
  if (previous.members.length !== migrated.members.length || previous.pairs.length !== migrated.pairs.length) {
    throw new Error('The pinned Farm duo roster changed.')
  }
  for (const [index, former] of previous.members.entries()) {
    const current = migrated.members[index]
    if (!current || former.order !== current.order || former.tier !== current.tier || former.role !== current.role) {
      throw new Error('A Farm duo participant could not be matched.')
    }
    if (!soulId.test(current.id)) continue
    if (!official.has(current.id) || cards.has(current.id)) throw new Error('A Farm duo participant is outside the official roster.')
    bySource.set(former.id, current.id)
    cards.set(current.id, { id: current.id, key: current.id, name: official.get(current.id), role: current.role,
      tier: current.tier, order: current.order })
  }
  const pairs = [], seen = new Set()
  for (const [index, former] of previous.pairs.entries()) {
    const current = migrated.pairs[index]
    if (!current || current.id !== former.id || !pairKey.test(current.id) || seen.has(current.id) ||
        !Array.isArray(former.members) || former.members.length !== 2 || former.members[0] === former.members[1]) {
      throw new Error('A Farm duo pair could not be matched.')
    }
    seen.add(current.id)
    const members = former.members.map(id => bySource.get(id))
    if (members.some(id => !id)) continue
    const key = [...members].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).join(':')
    pairs.push({ id: 'farm-' + key.replace(':', '-'), key, members, owner: bySource.get(former.owner) })
  }
  const active = new Set(pairs.flatMap(pair => pair.members))
  if (!pairs.length || pairs.some(pair => !pair.members.includes(pair.owner))) throw new Error('The canonical Farm duo roster is incomplete.')
  return { schemaVersion: 1, kind: 'duo-splash-roster', universe: 'farm-life', source: 'canon-roster',
    sourceSha256: createHash('sha256').update(encode(pairs)).digest('hex'),
    members: [...cards.values()].filter(card => active.has(card.id)), pairs }
}

async function main() {
  const { values } = parseArgs({ options: { content: { type: 'string' }, ranker: { type: 'string' }, apply: { type: 'boolean' } } })
  const root = await realpath(values.content), ranker = await realpath(values.ranker)
  if (basename(root) !== 'content' || basename(ranker) !== 'ranker') throw new Error('Choose the installed Art Authoring and Ranker roots.')
  const area = 'uma-farm/roster/categories/duo-splash'
  const home = join(root, area), pairs = join(home, 'pairs'), roster = join(home, 'roster.json')
  if (await realpath(home) !== home || await realpath(pairs) !== pairs || await realpath(roster) !== roster) {
    throw new Error('The Farm duo roster is redirected.')
  }
  const priorRoot = join(ranker, 'archive', 'art-before-soul-ids-v2')
  const oldRoster = join(priorRoot, 'documents', area, 'roster.json')
  if (await realpath(oldRoster) !== oldRoster) throw new Error('The backed-up duo roster is redirected.')
  const currentBytes = await readFile(roster), migrated = json(currentBytes)
  if (migrated.source === 'canon-roster') {
    console.log(JSON.stringify({ canonPairs: migrated.pairs.length, alreadyInstalled: true }))
    return
  }
  const previous = json(await readFile(oldRoster))
  const index = json(await readFile(join(root, 'uma-farm/roster/ranker/character-index.json')))
  const official = new Map(index.officialBoards.flatMap(board => board.members.map(member => [member.identity, member.name])))
  if (official.size !== 200 || [...official.keys()].some(id => !soulId.test(id))) throw new Error('Install the official Farm soul roster first.')
  const next = canonDuoRoster(previous, migrated, official)
  const planned = new Set(migrated.pairs.map(pair => pair.id))
  const directories = await readdir(pairs, { withFileTypes: true })
  // A preflight only accepts the old empty scaffold. Every other entry stays in place.
  if (directories.length !== planned.size || directories.some(dir => !dir.isDirectory() || !planned.has(dir.name))) {
    throw new Error('The Farm duo tree contains an unexpected path.')
  }
  for (const folder of directories) {
    const path = join(pairs, folder.name)
    const files = await readdir(path, { withFileTypes: true })
    if (files.length !== 2 || files.some(file => !file.isFile() || !['manifest.json', 'pair.json'].includes(file.name))) {
      throw new Error('A Farm duo folder has authored work outside the empty scaffold.')
    }
    if (await realpath(path) !== path || await realpath(join(path, 'manifest.json')) !== join(path, 'manifest.json')) {
      throw new Error('A Farm duo scaffold leaves the normal authoring tree.')
    }
    const data = json(await readFile(join(path, 'manifest.json')))
    if (data.kind !== 'duo-splash' || !Array.isArray(data.assets) || data.assets.length) throw new Error('A Farm duo scaffold contains authored art.')
  }
  const retired = join(priorRoot, 'farm-duo-scaffolds')
  if (await lstat(retired).catch(error => { if (error.code !== 'ENOENT') throw error })) throw new Error('The old Farm duo archive is occupied.')
  console.log(JSON.stringify({ canonPairs: next.pairs.length, canonParticipants: next.members.length,
    parkedPairs: previous.pairs.length - next.pairs.length, apply: Boolean(values.apply) }))
  if (!values.apply) return
  const stage = await mkdtemp(join(home, '.canon-duos-'))
  const newPairs = join(stage, 'pairs'), newRoster = join(stage, 'roster.json')
  const cards = new Map(next.members.map(card => [card.id, card]))
  for (const pair of next.pairs) {
    const folder = join(newPairs, pair.id)
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, 'pair.json'), encode({ ...pair, participants: pair.members.map(id => cards.get(id)) }), { flag: 'wx' })
    await writeFile(join(folder, 'manifest.json'), encode({ schemaVersion: 1, kind: 'duo-splash', pair: pair.id, assets: [] }), { flag: 'wx' })
  }
  await writeFile(newRoster, encode(next), { flag: 'wx' })
  if (!(await readFile(roster)).equals(currentBytes) || await realpath(dirname(retired)) !== dirname(retired)) {
    throw new Error('The Farm duo roster or archive path changed before selection.')
  }
  await rename(pairs, retired)
  let inPlace = false
  try {
    await rename(newPairs, pairs)
    inPlace = true
    await rename(newRoster, roster)
  } catch (error) {
    if (inPlace) await rename(pairs, newPairs)
    await rename(retired, pairs)
    throw error
  }
  await rmdir(stage)
  console.log(JSON.stringify({ installed: next.pairs.length }))
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main().catch(error => {
  console.error(error.code ? 'Farm duo migration failed (' + error.code + ').' : error.message)
  process.exitCode = 1
})
