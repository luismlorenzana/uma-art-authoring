import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { ownerPrivatePath } from '../src/owner-private-boundary.mjs'

const worlds = ['uma-farm', 'uma-cyberpunk', 'uma-quest']
const soul = /^soul-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const legacyKey = /^[a-z\d][a-z\d-]*$/
const textFiles = new Set(['.json', '.md', '.html', '.txt', '.yaml', '.yml', '.csv', '.ts', '.mjs'])
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const json = bytes => JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n')
const publicPath = name => !name.startsWith('.') && !ownerPrivatePath(name)
const under = (base, path) => {
  const child = relative(base, path)
  return child !== '' && child !== '..' && !child.startsWith('..' + sep) && !isAbsolute(child)
}
const asPath = path => path.split(sep).join('/')
const sequence = id => ['T1', 'T2', 'T3', 'T4'].includes(id)
const safeEntry = ent => publicPath(ent.name) && !ent.isSymbolicLink()
const textOf = bytes => bytes.toString('utf8').replace(/^\uFEFF/, '')
const direct = (obj, prop) => Object.prototype.hasOwnProperty.call(obj, prop)
const digestPattern = /\b[a-f0-9]{64}\b/g
const quote = term => term.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&')

async function info(path) {
  return fs.lstat(path).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
}

async function pool(items, concurrency, run) {
  let cursor = 0
  const result = Array(items.length)
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++
      result[index] = await run(items[index])
    }
  }))
  return result
}

async function collect(path, options = {}) {
  const files = [], directories = [], sealed = []
  let level = [path]
  while (level.length) {
    const children = await pool(level, 24, async dir => {
      const entries = await fs.readdir(dir, { withFileTypes: true })
      const pending = []
      for (const ent of entries) {
        const file = join(dir, ent.name)
        if (!safeEntry(ent)) {
          sealed.push(dir)
          continue
        }
        if (options.skip?.(file)) continue
        if (ent.isDirectory()) {
          directories.push(file)
          pending.push(file)
        }
        else if (ent.isFile() && (options.all || textFiles.has(extname(ent.name).toLowerCase()))) files.push(file)
      }
      return pending
    })
    level = children.flat()
  }
  return { files, directories, sealed }
}

function labelIndex(canon) {
  const labels = new Map(canon.groups.map(group => [group.id, group.label]))
  const names = new Map(canon.souls.map(({ id, displayName }) => [id, displayName]))
  const slots = new Map(canon.placements.map(({ group, tier, slot, soulId }) => [[group, 'T' + tier, slot].join('/'), soulId]))
  if (labels.size !== 5 || names.size !== 200 || slots.size !== 200 ||
      new Set(slots.values()).size !== 200 || [...names].some(([id, name]) => !soul.test(id) || typeof name !== 'string') ||
      [...slots.values()].some(id => !names.has(id))) throw new Error('Incomplete canon placement.')
  return { labels, names, slots }
}

const termTable = () => {
  const values = new Map()
  return {
    add(from, to) {
      if (typeof from !== 'string' || !from || from === to) return
      if (!values.has(from)) values.set(from, to)
      else if (values.get(from) !== to) values.set(from, null)
    },
    get: from => values.get(from),
    keys: () => [...values].filter(([, to]) => to).map(([from]) => from),
  }
}

function substitutions(aliases, names, groups) {
  const quoted = terms => terms.sort((a, b) => b.length - a.length).map(quote).join('|')
  const ids = aliases.keys().filter(key => key.length >= 4 && /[a-z]/i.test(key))
  const actorPaths = quoted(aliases.keys())
  const oldGroups = quoted([...groups.keys()])
  const inPath = actorPaths && new RegExp('((?:actors|characters|franchise-cast)[/\\\\])(' + actorPaths + ')(?![\\w-])', 'g')
  const boardRoute = oldGroups && new RegExp('((?:character-art|gallery)[/\\\\][a-z-]+[/\\\\])(' + oldGroups + ')(?=[/\\\\?#"\\x27\\s]|$)', 'g')
  const words = [...new Set([...ids, ...names.keys()])]
  const prose = words.length && new RegExp('(?<![\\p{L}\\p{N}_])(?:' + quoted(words) + ')(?![\\p{L}\\p{N}_])', 'gu')
  const exact = input => aliases.get(input) ?? names.get(input) ?? input
  const text = input => {
    let result = input
    if (inPath) result = result.replace(inPath, (_, prefix, id) => prefix + aliases.get(id))
    if (boardRoute) result = result.replace(boardRoute, (_, prefix, key) => prefix + groups.get(key))
    if (prose) result = result.replace(prose, word => names.get(word) ?? aliases.get(word) ?? word)
    return result
  }
  return { text, exact }
}

const originalKind = /^(?:art|face|original(?:-art|-profile|-reference|-full-body)?|source-franchise|franchise-original)$/i
const sourceFields = new Set(['franchiseReference', 'rankerReference', 'sourceFranchise', 'originFranchise', 'originalFranchise',
  'sourceCharacterId', 'sourceOutfitId', 'sourceCharacterName', 'franchiseLabel', 'franchise'])
const groupFields = new Set(['board', 'boardId', 'group', 'franchiseBoard'])
const actorFields = new Set(['id', 'key', 'actor', 'actorId', 'actorKey', 'identity', 'unit', 'unitId', 'unitKey', 'characterKey',
  'soulId', 'wearer', 'wearerId', 'wearerKey', 'memberId', 'sourceActorId'])
const actorMaps = new Set(['characterNames', 'byActor', 'byCharacter', 'actorsById', 'byIdentity', 'platesByActor'])

function transform(value, replace, groups, field = '') {
  if (typeof value === 'string') {
    if (groupFields.has(field)) return groups.get(value) ?? replace.text(value)
    if (actorFields.has(field)) return replace.exact(value)
    return replace.text(value)
  }
  if (Array.isArray(value)) {
    const clean = ['references', 'originals'].includes(field) ?
      value.filter(row => !originalKind.test(typeof row?.kind === 'string' ? row.kind : '') &&
        !/^(?:ranker-original|source-franchise|franchise-original)$/i.test(row?.source ?? '')) : value
    return clean.map(row => transform(row, replace, groups, field))
  }
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).flatMap(([key, entry]) => {
    if (sourceFields.has(key)) return []
    const nextKey = actorMaps.has(field) ? replace.exact(key) : replace.text(key)
    const next = key === 'characterId' ? replace.exact(entry) : transform(entry, replace, groups, key)
    return [[nextKey, next]]
  }))
}

function reseal(files) {
  const originals = new Map(files.map(file => [sha(file.before), file]))
  const visiting = new Set(), completed = new Map()
  function resolveFile(file) {
    if (completed.has(file)) return completed.get(file)
    if (visiting.has(file)) throw new Error('A technical approval seal is circular.')
    visiting.add(file)
    const patched = textOf(file.after).replace(digestPattern, pin => {
      const source = originals.get(pin)
      return source && source !== file ? sha(resolveFile(source)) : pin
    })
    const after = patched === textOf(file.after) ? file.after : Buffer.from(patched)
    completed.set(file, after)
    visiting.delete(file)
    return after
  }
  return files.map(file => ({ ...file, after: resolveFile(file) }))
}

function checklist(world, boards, revision) {
  return Buffer.from('# Official authoring checklist\n\nRoster revision ' + revision + '\n\n' + boards.map(board =>
    '## ' + board.label + '\n\n' + board.members.map(member =>
      '- [ ] ' + member.tier + ' · ' + member.spot + ' · ' + member.name + ' ([album](/character-art/' +
      world + '/' + board.id + '/' + member.identity + '))').join('\n')).join('\n\n') + '\n')
}

async function blueprint(root, ranker, canon) {
  const { labels, names, slots } = labelIndex(canon)
  const aliases = termTable(), displayNames = termTable(), groups = new Map()
  const edits = [], albumMoves = [], retire = [], folders = [], removed = new Set(), cards = new Map()
  const report = []
  const retired = join(ranker, 'archive', 'art-before-soul-ids-v2')
  function archive(world, root, source) {
    if (!under(root, source) || removed.has(source)) return
    for (let parent = dirname(source); under(root, parent); parent = dirname(parent)) if (removed.has(parent)) return
    removed.add(source)
    retire.push({ from: source, to: join(retired, world, relative(root, source)) })
  }
  for (const world of worlds) {
    const base = join(root, world), roster = join(base, 'roster'), indexPath = join(roster, 'ranker/character-index.json')
    if (await fs.realpath(roster) !== roster) throw new Error('An authoring roster leaves its installed workspace.')
    const before = await fs.readFile(indexPath)
    const index = json(before)
    if (index.canonRosterRevision === canon.rosterRevision) {
      report.push({ world, officialAlbums: 200, alreadyInstalled: true })
      continue
    }
    if ((index.franchiseRevision ?? index.revision) !== canon.albums?.sourceRevision || index.officialBoards?.length !== 5) {
      throw new Error('Album and canon placement revisions disagree for ' + world + '.')
    }
    const seen = new Set()
    const officialBoards = await Promise.all(index.officialBoards.map(async board => {
      const group = canon.albums.groups[['uma', 'gen', 'group-4', 'group-3', 'group-5'].indexOf(board.id)]
      if (!labels.has(group) || board.members.length !== 40) throw new Error('Expected five complete official album groups.')
      groups.set(board.id, group)
      const members = await pool(board.members, 12, async member => {
        const { identity, key, tier, spot, folder, album } = member
        const id = slots.get([group, tier, spot].join('/'))
        if (!sequence(tier) || !id || seen.has(id) || !legacyKey.test(identity) || folder !== 'actors/' + identity) {
          throw new Error('An official album has no unique canon placement.')
        }
        seen.add(id)
        const from = join(roster, folder), to = join(roster, 'actors', id)
        if ((await info(to)) || await fs.realpath(from) !== from) throw new Error('An official actor folder is missing, linked, or already occupied.')
        const cardPath = join(from, 'character.json')
        const card = json(await fs.readFile(cardPath))
        if (card.id !== identity) throw new Error('The album record disagrees with the installed actor.')
        for (const alias of [identity, key, card.key]) aliases.add(alias, id)
        for (const name of [member.name, card.name]) displayNames.add(name, names.get(id))
        for (const ref of card.references ?? []) {
          if (!originalKind.test(ref.kind ?? '') || typeof ref.file !== 'string') continue
          const source = resolve(from, ref.file)
          if (under(from, source) && !ownerPrivatePath(ref.file) && (await info(source))?.isFile() &&
              await fs.realpath(source) === source) archive(world, base, source)
        }
        cards.set(cardPath, { id, name: names.get(id), board: group, tier, spot })
        albumMoves.push({ from, to })
        return { identity: id, key: id, name: names.get(id), folder: 'actors/' + id, tier, spot, album }
      })
      return { id: group, label: labels.get(group), members, tierLabels: Object.fromEntries(['T1', 'T2', 'T3', 'T4'].map(tier => [tier, 'Tier ' + tier.slice(1)])) }
    }))
    if (seen.size !== 200) throw new Error('The official album roster is incomplete.')
    officialBoards.sort((a, b) => a.id.localeCompare(b.id))
    console.log(JSON.stringify({ stage: 'official', world, albums: seen.size }))
    const allow = new Set(albumMoves.filter(move => under(roster, move.from)).map(move => basename(move.from)))
    const actors = join(roster, 'actors')
    const retiredActors = (await fs.readdir(actors, { withFileTypes: true })).filter(ent =>
      ent.isDirectory() && safeEntry(ent) && legacyKey.test(ent.name) && !allow.has(ent.name))
    await pool(retiredActors, 12, async ent => {
      const source = join(actors, ent.name)
      const scan = await collect(source, { all: true })
      if (!scan.sealed.length) archive(world, base, source)
      else for (const file of scan.files) archive(world, base, file)
    })
    for (const path of ['roster/ranker/saved-links.json', 'roster/ranker/dlc-checklist.md', 'roster/ranker/handoff', 'archive']) {
      const source = join(base, path)
      const stat = await info(source)
      if (stat?.isDirectory()) {
        const scan = await collect(source, { all: true })
        if (scan.sealed.length) for (const file of scan.files) archive(world, base, file)
        else archive(world, base, source)
      } else if (stat?.isFile()) archive(world, base, source)
    }
    const installed = { schemaVersion: 1, kind: 'ranker-albums', revision: canon.placementRevision, actorLayout: 'stable-id',
      canonRosterRevision: canon.rosterRevision, canonPlacementRevision: canon.placementRevision,
      officialBoards, dlcBoards: [], history: [] }
    edits.push({ path: indexPath, before, after: encode(installed) })
    const checklistPath = join(roster, 'ranker/official-checklist.md')
    edits.push({ path: checklistPath, before: await fs.readFile(checklistPath), after: checklist(world, officialBoards, canon.rosterRevision) })
    folders.push(join(base, 'roster'), join(base, 'work'), join(base, 'enemies'))
    report.push({ world, officialAlbums: seen.size, retiredAlbums: retiredActors.length })
    console.log(JSON.stringify({ stage: 'indexed', ...report.at(-1) }))
  }
  const replace = substitutions(aliases, displayNames, groups)
  const excluded = new Set(edits.map(edit => edit.path))
  const scheduledRetire = file => {
    for (let path = file; under(root, path); path = dirname(path)) if (removed.has(path)) return true
    return false
  }
  const scanned = await Promise.all(folders.map(folder => collect(folder, { all: true, skip: scheduledRetire })))
  const files = scanned.flatMap(result => result.files).filter(path => textFiles.has(extname(path).toLowerCase()) && !excluded.has(path))
  const metadata = await pool(files, 40, async path => {
    const before = await fs.readFile(path)
    let after
    if (extname(path).toLowerCase() === '.json') {
      let old
      try { old = json(before) }
      catch (error) {
        if (cards.has(path)) throw error
        const next = replace.text(textOf(before))
        return { path, before, after: next === textOf(before) ? before : Buffer.from(next) }
      }
      const next = transform(old, replace, groups)
      const card = cards.get(path)
      if (card) {
        delete next.characterId
        if (typeof next.outfitId === 'number') delete next.outfitId
        Object.assign(next, { id: card.id, key: card.id, name: card.name, rankerPlacement: {
        scope: 'official', board: card.board, band: card.tier, label: 'Tier ' + card.tier.slice(1), spot: card.spot,
        revision: canon.placementRevision,
        } })
      }
      if (JSON.stringify(old) !== JSON.stringify(next)) after = encode(next)
    } else {
      const source = textOf(before)
      const next = replace.text(source)
      if (next !== source) after = Buffer.from(next)
    }
    return { path, before, after: after ?? before }
  })
  // Resolve technical seals after all path and ID edits. Art bytes and owner verdicts are untouched.
  console.log(JSON.stringify({ stage: 'scanned', documents: metadata.length, reservedBoundaries: scanned.reduce((sum, scan) => sum + scan.sealed.length, 0) }))
  const sealed = reseal([...edits, ...metadata])
  const protectedParents = scanned.flatMap(scan => scan.sealed)
  const currentAlbums = new Set(albumMoves.map(move => move.from))
  const insideReserved = file => protectedParents.some(parent => parent === file || under(file, parent))
  const renameInside = scanned.flatMap(scan => [...scan.files, ...scan.directories]).flatMap(from => {
    if (currentAlbums.has(from) || insideReserved(from)) return []
    const old = basename(from)
    const next = replace.text(old)
    return next === old || !/^[a-zA-Z0-9][a-zA-Z0-9_. -]*$/.test(next) ||
      next.toLowerCase() === old.toLowerCase() ? [] : [{ from, to: join(dirname(from), next) }]
  }).sort((a, b) => b.from.length - a.from.length)
  const renamed = new Set(renameInside.map(entry => entry.from))
  const albumTransfers = []
  for (const move of albumMoves) {
    if (!insideReserved(move.from)) {
      albumTransfers.push(move)
      continue
    }
    // Never move a directory containing reserved material. Relocate the normal files individually.
    for (const scan of scanned) for (const from of scan.files) {
      if (!under(move.from, from)) continue
      const parts = relative(move.from, from).split(sep)
      let path = move.from
      const target = parts.map(part => {
        path = join(path, part)
        return renamed.has(path) ? replace.text(part) : part
      })
      albumTransfers.push({ from: join(move.from, ...target), to: join(move.to, ...target) })
    }
  }
  return { report, edits: sealed.filter(file => !file.before.equals(file.after)), albumMoves, albumTransfers, renameInside, retire }
}

async function apply(migration, root, ranker) {
  const executed = []
  const writes = []
  const move = async (from, to) => {
    if (!under(root, from) || (!under(root, to) && !under(ranker, to))) throw new Error('A move escaped the migration roots.')
    if (await info(to)) throw new Error('A migration destination already exists.')
    await fs.mkdir(dirname(to), { recursive: true })
    await fs.rename(from, to)
    executed.push([from, to])
  }
  const write = async (file, bytes) => {
    const temp = file + '.soul-cutover-' + process.pid
    await fs.writeFile(temp, bytes, { flag: 'wx' })
    await fs.rename(temp, file)
  }
  try {
    const backupRoot = join(ranker, 'archive', 'art-before-soul-ids-v2', 'documents')
    await pool(migration.edits, 24, async file => {
      if (!(await fs.readFile(file.path)).equals(file.before)) throw new Error('Authoring metadata changed during the migration.')
      const backup = join(backupRoot, relative(root, file.path))
      if (!under(backupRoot, backup)) throw new Error('A metadata backup escaped Ranker.')
      await fs.mkdir(dirname(backup), { recursive: true })
      await fs.writeFile(backup, file.before, { flag: 'wx' }).catch(async error => {
        if (error.code !== 'EEXIST' || !(await fs.readFile(backup)).equals(file.before)) throw error
      })
    })
    console.log(JSON.stringify({ stage: 'backed-up', metadata: migration.edits.length }))
    for (const entry of migration.retire) await move(entry.from, entry.to)
    for (let start = 0; start < migration.edits.length; start += 24) {
      const outcome = await Promise.allSettled(migration.edits.slice(start, start + 24).map(async file => {
        await write(file.path, file.after)
        writes.push(file)
      }))
      const failed = outcome.find(result => result.status === 'rejected')
      if (failed) throw failed.reason
    }
    for (const entry of migration.renameInside) await move(entry.from, entry.to)
    for (const entry of migration.albumTransfers) await move(entry.from, entry.to)
  } catch (error) {
    for (const [from, to] of executed.reverse()) await fs.rename(to, from)
    for (const file of writes.reverse()) await write(file.path, file.before)
    throw error
  }
}

async function main() {
  const { values } = parseArgs({ options: { content: { type: 'string' }, ranker: { type: 'string' }, apply: { type: 'boolean' } } })
  if (!values.content || !values.ranker) throw new Error('Supply the Art Authoring content path and the Ranker content path.')
  const root = await fs.realpath(values.content), ranker = await fs.realpath(values.ranker)
  if (basename(root) !== 'content' || basename(ranker) !== 'ranker' || under(root, ranker) || under(ranker, root)) {
    throw new Error('Use separate installed Art Authoring and Ranker content directories.')
  }
  const canon = json(await fs.readFile(join(ranker, 'neutral-roster/editions-v2.json')))
  const migration = await blueprint(root, ranker, canon)
  const stats = { albums: migration.report, movedOfficialAlbums: migration.albumMoves.length,
    updatedMetadataFiles: migration.edits.length, renamedPaths: migration.renameInside.length, retiredEntries: migration.retire.length }
  console.log(JSON.stringify({ stage: 'planned', ...stats }))
  if (values.apply) {
    await apply(migration, root, ranker)
    console.log(JSON.stringify({ stage: 'applied', ...stats }))
  }
}

export { reseal, substitutions, termTable, transform }

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main().catch(error => {
  console.error(error instanceof SyntaxError ? 'Invalid JSON in authoring metadata.' : error.code ?
    'Authoring migration filesystem error (' + error.code + ').' : error.message)
  process.exitCode = 1
})
