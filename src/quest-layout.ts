import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, join, posix, relative, resolve } from 'node:path'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { digest } from './private-art.js'
import { albumIndexFile, isSafeAlbumFolder, questCharacterFolder, rankedAlbums, safeAlbumId, type AlbumMember, type FranchiseAlbumKind, type RankerAlbumIndex } from './ranker-album-data.js'
import { questAlbumAliasesFile, rosterRoot } from './workspace-layout.mjs'

const world = 'uma-quest/'
const roster = world + 'roster/'
const work = world + 'work/'
const indexFile = roster + 'cast/' + albumIndexFile
const aliasesFile = roster + questAlbumAliasesFile
const workflow = 'docs/workflows/uma-quest.md'
const json = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n')
const slashed = (path: string) => path.replaceAll('\\', '/')

interface Actor extends AlbumMember { album: FranchiseAlbumKind }
interface Item { from: string; to: string; before: Buffer; after: Buffer }

export function migrateQuestLayout(content: string, { apply = false } = {}) {
  const root = realpathSync(content)
  if (relative(join(root, roster), realpathSync(rosterRoot(root, 'high-fantasy'))) !== '') throw new Error('Quest roster is outside its canonical workspace.')
  const plain = (name: string) => {
    if (!name.startsWith(world) || ownerPrivatePath(name) || name.split('/').some(part => !part || part === '.' || part === '..' || part.includes(':') || part.includes('\\'))) {
      throw new Error('A Quest layout path is outside the normal workspace.')
    }
    const path = resolve(root, name)
    let ancestor = path
    while (!existsSync(ancestor)) ancestor = dirname(ancestor)
    if (lstatSync(ancestor).isSymbolicLink() || relative(ancestor, realpathSync(ancestor)) !== '') throw new Error('A Quest layout path redirects outside its expected location.')
    return path
  }
  const read = (file: string) => readFileSync(plain(file))
  const optional = (file: string) => existsSync(plain(file)) ? read(file) : undefined
  const parse = (bytes: Buffer) => JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))
  const indexBytes = read(indexFile)
  const index = parse(indexBytes) as RankerAlbumIndex
  if (index.schemaVersion !== 1 || index.kind !== 'ranker-albums' || !index.franchiseBoards?.length) throw new Error('Install the Quest franchise boards first.')

  const actors = new Map<string, Actor>()
  const entries = [...rankedAlbums.flatMap(album => (index.albums[album] ?? []).map(member => ({ ...member, album }))),
    ...(index.albums.lieutenants ?? []).map(member => ({ ...member, album: 'lieutenants' as const })),
    ...index.franchiseBoards.flatMap(board => board.members)]
  for (const member of entries) {
    if (!safeAlbumId(member.identity) || !safeAlbumId(member.key) || !isSafeAlbumFolder(member.folder, member.album, member.identity)) {
      throw new Error('The Quest index contains an invalid character folder.')
    }
    const earlier = actors.get(member.identity)
    if (earlier && earlier.folder !== member.folder) throw new Error('A Quest actor has conflicting indexed folders.')
    if (!earlier) actors.set(member.identity, member)
  }

  const aliasBytes = optional(aliasesFile)
  const prior = aliasBytes ? parse(aliasBytes) : { schemaVersion: 1, kind: 'quest-album-path-aliases', paths: {} }
  if (prior.schemaVersion !== 1 || prior.kind !== 'quest-album-path-aliases' || !prior.paths || typeof prior.paths !== 'object') {
    throw new Error('Invalid Quest legacy path index.')
  }
  const aliases = new Map<string, string>()
  const addAlias = (from: string, to: string) => {
    plain(roster + from)
    plain(roster + to)
    if (from === to) return
    if (aliases.has(from) && aliases.get(from) !== to) throw new Error('A Quest legacy path belongs to two albums.')
    aliases.set(from, to)
  }
  for (const [from, to] of Object.entries(prior.paths)) {
    if (typeof to !== 'string' || !/^franchise-cast\/[a-z0-9][a-z0-9-]*(?:\/character-sprites)?$/.test(to)) throw new Error('Invalid Quest legacy alias.')
    addAlias(from, to)
  }
  for (const actor of actors.values()) {
    const target = questCharacterFolder(actor.identity)
    addAlias(actor.folder, target)
    const sprites = actor.album === 'characters' ? 'categories/character-sprites/characters/' + actor.key
      : (actor.album === 'bosses' ? 'enemies/' : actor.album === 'franchise' ? '' : 'enemies/lieutenants/') + 'categories/character-sprites/characters/' + actor.identity
    addAlias(sprites, target + '/character-sprites')
    const oldCard = optional(roster + actor.folder + '/character.json'), newCard = optional(roster + target + '/character.json')
    if (!oldCard && !newCard) throw new Error('An indexed Quest actor is missing its identity record.')
    if ([oldCard, newCard].some(card => card && String(parse(card).id) !== actor.identity)) throw new Error('A Quest folder belongs to a different actor.')
  }

  const prefixes = [...aliases.keys()].sort((a, b) => b.length - a.length)
  const map = (name: string) => {
    if (!name.startsWith(roster)) return name
    const end = name.slice(roster.length)
    const found = prefixes.find(prefix => end === prefix || end.startsWith(prefix + '/'))
    return found ? roster + aliases.get(found) + end.slice(found.length) : name
  }
  const updateMembers = (members: AlbumMember[]) => members.map(member => ({ ...member, folder: questCharacterFolder(member.identity) }))
  const nextIndex: RankerAlbumIndex = { ...index, questLayout: 'franchise-cast',
    albums: Object.fromEntries(Object.entries(index.albums).map(([album, members]) => [album, updateMembers(members)])),
    franchiseBoards: index.franchiseBoards.map(board => ({ ...board, members: board.members.map(member => ({ ...member, folder: questCharacterFolder(member.identity) })) })),
  }

  const rewrites: Item[] = [], retired = new Map<string, Buffer>(), prunable = new Set<string>()
  const targets = new Map<string, Buffer>()
  const oldBrief = /^(?:brief\.md|quest-authoring\.md|README\.md|handoff\.md)$/i
  const obsolete = (name: string) => {
    const match = /^(?:franchise-cast\/[a-z0-9-]+|characters\/[a-z0-9-]+|enemies\/(?:lieutenants\/)?cast\/tier-\d+\/[a-z0-9-]+\/[a-z0-9-]+)\/([^/]+)$/i.exec(name.slice(roster.length))
    return !!match && oldBrief.test(match[1]!)
  }
  function link(value: string, from: string, to: string) {
    const match = /^([^?#]*)(.*)$/.exec(value)!
    const file = match[1]!
    if (!file || ownerPrivatePath(file)) return value
    const local = /^(http:\/\/(?:127\.0\.0\.1|localhost):4323)?\/(uma-quest\/roster\/|high-fantasy\/)(.+)$/.exec(file)
    if (local) return (local[1] ?? '') + '/' + map(roster + local[3]) + match[2]
    if (file.startsWith(roster)) return map(file) + match[2]
    if (!/^(?:\.\.?\/|[a-zA-Z0-9_-]+\/)/.test(file) || file.includes(':') || file.includes('\\') || /\s/.test(file)) return value
    const original = posix.normalize(posix.join(posix.dirname(from), file))
    if (!original.startsWith(world) && !original.startsWith('uma-farm/') && !original.startsWith('uma-cyberpunk/') && !original.startsWith('reference-cache/')) return value
    const next = map(original)
    return next === original && from === to ? value : posix.relative(posix.dirname(to), next) + match[2]
  }
  function rewritten(from: string, to: string, before: Buffer) {
    const suffix = posix.extname(from)
    if (!['.json', '.html', '.md'].includes(suffix)) return before
    const text = before.toString('utf8')
    if (suffix === '.json') {
      if (!['study.json', 'inputs.json', 'manifest.json', 'roster.json'].includes(posix.basename(from))) return before
      const value = parse(before)
      const fields = new Set(['file', 'path', 'image', 'sourceFile', 'identityFile', 'replaces', 'supersededBy', 'url', 'href', 'sourceStudy', 'record'])
      const after = JSON.stringify(value, (key, item) => typeof item === 'string' && fields.has(key) ? link(item, from, to) : item, 2) + '\n'
      return after === JSON.stringify(value, null, 2) + '\n' ? before : Buffer.from(after)
    }
    const after = suffix === '.html' ? text.replace(/(\b(?:href|src)=)(["'])([^"']*)\2/gi,
      (_match, attr: string, quote: string, value: string) => attr + quote + link(value, from, to) + quote)
      : text.replace(/(\]\()([^\s)]+)(\))/g, (_match, open: string, value: string, close: string) => open + link(value, from, to) + close)
    return after === text ? before : Buffer.from(after)
  }
  function add(from: string) {
    const before = read(from)
    if (obsolete(from) && !before.includes(workflow)) { retired.set(from, before); return }
    const to = map(from), after = rewritten(from, to, before)
    if (from === to && before.equals(after)) return
    const target = targets.get(to) ?? optional(to)
    if (from !== to && target && !target.equals(after)) throw new Error('Two Quest files would occupy the same canonical path. Resolve the conflict first.')
    targets.set(to, after)
    rewrites.push({ from, to, before, after })
  }
  const walked = new Set<string>()
  function walk(dir: string, moving = false) {
    const full = plain(dir)
    if (walked.has(dir) || !existsSync(full)) return
    walked.add(dir)
    if (moving) prunable.add(dir)
    for (const entry of readdirSync(full, { withFileTypes: true })) {
      const file = dir + '/' + entry.name
      if (ownerPrivatePath(entry.name)) {
        if (moving) throw new Error('An owner-managed path is inside a folder marked for migration.')
        continue
      }
      if (entry.isSymbolicLink()) {
        if (moving) throw new Error('A linked file is inside a folder marked for migration.')
        continue
      }
      if (entry.isDirectory()) walk(file, moving)
      else if (entry.isFile() && (moving || obsolete(file) || /\.(?:html|md|json)$/i.test(file))) add(file)
    }
  }
  for (const from of prefixes) walk(roster + from, true)
  for (const actor of actors.values()) walk(roster + questCharacterFolder(actor.identity))
  walk(work + 'farm-style-pilot')
  walk(roster + 'authoring-standard')
  if (optional(roster + 'cast/roster.json')) add(roster + 'cast/roster.json')
  for (const file of ['README.md', 'handoff.md', 'approved/style-guide.md', 'cast/authoring-checklist.md']) {
    const name = roster + file, bytes = optional(name)
    if (bytes && !bytes.includes(workflow)) retired.set(name, bytes)
  }
  for (const file of walked) {
    if (!file.startsWith(roster + 'authoring-standard')) continue
    for (const entry of readdirSync(plain(file), { withFileTypes: true })) {
      if (entry.isFile() && !ownerPrivatePath(entry.name) && /\.(?:md|txt|html)$/i.test(entry.name)) {
        const name = file + '/' + entry.name
        retired.set(name, read(name))
      }
    }
  }

  const nextAliases = json({ schemaVersion: 1, kind: 'quest-album-path-aliases', paths: Object.fromEntries([...aliases].sort()) })
  const replace = (file: string, before: Buffer | undefined, after: Buffer) => {
    if (before?.equals(after)) return
    const path = plain(file)
    const current = optional(file)
    if (before ? !current?.equals(before) : !!current) throw new Error('A Quest migration input changed. Run the planning check again.')
    mkdirSync(dirname(path), { recursive: true })
    const temporary = path + '.' + randomUUID() + '.tmp'
    writeFileSync(temporary, after, { flag: 'wx' })
    try { renameSync(temporary, path) } catch (error) { unlinkSync(temporary); throw error }
  }

  if (apply) {
    for (const item of rewrites) {
      if (item.from === item.to) continue
      const source = plain(item.from), target = plain(item.to)
      if (!read(item.from).equals(item.before)) throw new Error('A study changed during the Quest migration.')
      if (!existsSync(target)) {
        mkdirSync(dirname(target), { recursive: true })
        if (item.before.equals(item.after)) copyFileSync(source, target, constants.COPYFILE_EXCL)
        else writeFileSync(target, item.after, { flag: 'wx' })
      }
      if (digest(read(item.to)) !== digest(item.after)) throw new Error('A canonical Quest copy failed verification.')
    }
    for (const item of rewrites) if (item.from === item.to && !retired.has(item.from)) replace(item.from, item.before, item.after)
    replace(aliasesFile, aliasBytes, nextAliases)
    replace(indexFile, indexBytes, json(nextIndex))
    const remove = (file: string, expected: Buffer) => {
      if (read(file).equals(expected)) unlinkSync(plain(file))
      else throw new Error('A legacy Quest file changed before cleanup. Run the planning check again.')
    }
    for (const item of rewrites) if (item.from !== item.to) remove(item.from, item.before)
    for (const [file, before] of retired) remove(file, before)
    for (const dir of [...prunable].sort((a, b) => b.length - a.length)) {
      const path = plain(dir)
      if (existsSync(path) && !readdirSync(path).length) rmdirSync(path)
    }
    for (const dir of prunable) {
      let parent = posix.dirname(dir)
      while (parent !== roster.slice(0, -1) && existsSync(plain(parent)) && !readdirSync(plain(parent)).length) {
        rmdirSync(plain(parent))
        parent = posix.dirname(parent)
      }
    }
  }
  return { applied: apply, actors: actors.size, legacyPaths: aliases.size, filesToMove: rewrites.filter(item => item.from !== item.to).length,
    localLinkUpdates: rewrites.filter(item => item.from === item.to && !retired.has(item.from)).length, supersededDocs: retired.size,
    indexUpdate: !indexBytes.equals(json(nextIndex)), aliasUpdate: !aliasBytes?.equals(nextAliases) }
}
