import { lstatSync, mkdirSync, readdirSync, realpathSync, readlinkSync, renameSync, rmdirSync, symlinkSync, unlinkSync } from 'node:fs'
import { dirname, isAbsolute, join, relative } from 'node:path'
import { parseArgs } from 'node:util'
import { authoring, content } from '../paths.mjs'
import { enemiesRoot, isRosterLink, legacyRosterRoot, rosterRoot, universeFolders, universeId, worldRoot } from '../src/workspace-layout.mjs'

const { values, positionals } = parseArgs({ allowPositionals: true, options: { apply: { type: 'boolean' }, work: { type: 'boolean' } } })
const id = positionals.length === 1 ? universeId(positionals[0]) : undefined
if (!id) throw new Error('Usage: pnpm layout:move <uma-farm|uma-cyberpunk|uma-quest> [--work] [--apply]')
const storage = realpathSync(content)
const old = legacyRosterRoot(storage, id)
const target = rosterRoot(storage, id)
const enemies = enemiesRoot(storage, id)
const world = worldRoot(storage, id)
const oldParent = legacyRosterRoot(storage, '')
const authoringRoot = realpathSync(authoring)
if (relative(authoringRoot, storage) !== '' && relative(authoringRoot, realpathSync(oldParent)) !== '') {
  throw new Error('The authoring override is outside the standard layout.')
}

function stat(path) {
  try { return lstatSync(path) } catch (error) { if (error.code !== 'ENOENT') throw error }
}
function verifyTree(root) {
  const ownerOnly = /^(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets|personal-studio)$|\.private\./i
  const pending = [root]
  let entries = 0
  while (pending.length) {
    const folder = pending.pop()
    for (const item of readdirSync(folder, { withFileTypes: true })) {
      if (ownerOnly.test(item.name)) throw new Error('An excluded path requires an owner-managed move. No paths were moved.')
      const path = join(folder, item.name)
      if (item.isDirectory()) pending.push(path)
      else if (item.isSymbolicLink() && !isAbsolute(readlinkSync(path))) {
        throw new Error('A relative filesystem link requires review before moving this folder.')
      }
      entries++
    }
  }
  return entries
}

function groupWork() {
  if (!stat(target)?.isDirectory()) {
    throw new Error('Relocate this universe roster before grouping its working files.')
  }
  const work = join(world, 'work')
  const existingWork = stat(work)
  if (!stat(world)?.isDirectory() || existingWork && !existingWork.isDirectory()) throw new Error('The world workspace is redirected.')
  const plans = []
  const areas = ['item-studies', 'portrait-drafts', 'review-plans', 'scene-studies', 'splash-art', 'spring-baseline',
    'wardrobe-drafts', 'workflow-maintenance']
  for (const area of areas) {
    for (const name of [id, ...(id === 'farm-life' ? ['farm'] : id === 'high-fantasy' ? ['quest'] : [])]) {
      plans.push({ group: area, source: join(storage, 'authoring', area, name), destination: join(work, area) })
    }
  }
  for (const entry of readdirSync(storage, { withFileTypes: true })) {
    const group = id === 'farm-life' && /^farm-(?:publication|authoring-intake|spring)-[a-z0-9-]+$/.test(entry.name)
      ? 'stage-history'
      : id === 'cyberpunk' && entry.name === 'cyberpunk-four-pillars' ? 'handoff' : null
    if (group) plans.push({ group, source: join(storage, entry.name), destination: join(work, group, entry.name) })
  }

  const moves = []
  const destinations = new Set()
  for (const plan of plans) {
    const present = stat(plan.source)
    if (!present) continue
    if (relative(dirname(plan.source), realpathSync(dirname(plan.source))) !== '') {
      throw new Error('A source parent is redirected.')
    }
    for (const folder of [world, work, dirname(plan.destination)]) {
      const parent = stat(folder)
      if (parent && !parent.isDirectory()) throw new Error('A destination parent is redirected.')
    }
    const current = stat(plan.destination)
    if (present.isSymbolicLink() && current?.isDirectory() &&
        relative(plan.destination, realpathSync(plan.source)) === '') continue
    if (!present.isDirectory() || current || destinations.has(plan.destination)) {
      throw new Error('A working folder is redirected or its destination is occupied.')
    }
    destinations.add(plan.destination)
    moves.push({ ...plan, entries: verifyTree(plan.source) })
  }

  const groups = new Map()
  for (const move of moves) groups.set(move.group, (groups.get(move.group) ?? 0) + 1)
  console.log(JSON.stringify({ universe: universeFolders[id], moves: moves.length, groups: Object.fromEntries(groups),
    entries: moves.reduce((sum, move) => sum + move.entries, 0), apply: Boolean(values.apply) }))
  if (!values.apply) return
  if (!existingWork) mkdirSync(work)
  for (const move of moves) {
    mkdirSync(dirname(move.destination), { recursive: true })
    renameSync(move.source, move.destination)
    try {
      symlinkSync(move.destination, move.source, process.platform === 'win32' ? 'junction' : 'dir')
    } catch (error) {
      renameSync(move.destination, move.source)
      throw error
    }
  }
}

if (values.work) {
  groupWork()
  process.exit(0)
}

const source = stat(old)
const existingWorld = stat(world)
const existingEnemies = stat(enemies)
if (existingWorld && !existingWorld.isDirectory() || existingEnemies && !existingEnemies.isDirectory()) {
  throw new Error('A destination directory is a link or another file type.')
}
if (stat(target)?.isDirectory() && (!source || isRosterLink(storage, old, id))) {
  if (!existingEnemies) throw new Error('The separate enemies directory is missing.')
  console.log(universeFolders[id] + ' already uses the canonical roster.')
  process.exit(0)
}
if (!source?.isDirectory() || stat(target)) throw new Error('The source is missing or the destination already exists.')

const entries = verifyTree(old)
console.log(JSON.stringify({ universe: universeFolders[id], old, roster: target, enemies, entries, apply: Boolean(values.apply) }))
if (!values.apply) process.exit(0)

let madeWorld = false, madeEnemies = false, moved = false, linked = false
try {
  if (!existingWorld) { mkdirSync(world); madeWorld = true }
  if (!existingEnemies) { mkdirSync(enemies); madeEnemies = true }
  // A rename on the same volume retains file identities, metadata and existing hardlinks.
  renameSync(old, target)
  moved = true
  symlinkSync(target, old, process.platform === 'win32' ? 'junction' : 'dir')
  linked = true
  if (!isRosterLink(storage, old, id)) throw new Error('The old authoring path did not resolve to the canonical roster.')
} catch (error) {
  if (linked) unlinkSync(old)
  if (moved) renameSync(target, old)
  if (madeEnemies) rmdirSync(enemies)
  if (madeWorld) rmdirSync(world)
  throw error
}
