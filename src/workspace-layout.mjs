import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

import { ownerPrivatePath } from './owner-private-boundary.mjs'

export const universeFolders = Object.freeze({
  'farm-life': 'uma-farm',
  cyberpunk: 'uma-cyberpunk',
  'high-fantasy': 'uma-quest',
})

export const universeId = value => {
  if (Object.hasOwn(universeFolders, value)) return value
  return Object.keys(universeFolders).find(key => universeFolders[key] === value)
}


export function validateRankerTaxonomy(plan) {
  const taxonomy = plan?.artTaxonomy
  // Older exports can still be used to check an installed album.
  if (!taxonomy) return
  if (taxonomy.schemaVersion !== 1 || taxonomy.characterRoot !== 'character-art' ||
      taxonomy.enemyRoot !== 'enemy-art' || !Array.isArray(taxonomy.universes)) {
    throw new Error('Ranker export uses an unsupported art taxonomy.')
  }
  const expected = new Map(Object.entries(universeFolders))
  const boards = { 'farm-life': null, cyberpunk: 'cyberpunk', 'high-fantasy': 'quest' }
  for (const entry of taxonomy.universes) {
    if (!entry || !expected.has(entry.legacy) || expected.get(entry.legacy) !== entry.id ||
        boards[entry.legacy] !== entry.enemyBoard) {
      throw new Error('Ranker export disagrees with the authoring universe or enemy board.')
    }
    expected.delete(entry.legacy)
  }
  if (expected.size) throw new Error('Ranker export is missing an authoring universe.')
  if (taxonomy.characterGrouping !== undefined) {
    const ids = Array.isArray(taxonomy.boards) ? taxonomy.boards.map(board => board?.id) : []
    if (taxonomy.characterGrouping !== 'franchise-board' || ids.join('/') !== 'uma/gen/hsr/wuwa/zzz') {
      throw new Error('Ranker export has a different Character Art board layout.')
    }
  }
}

export const legacyRosterRoot = (content, id) => join(content, 'authoring', 'character-universes', id)
export const worldRoot = (content, id) => join(content, universeFolders[id])
export const rosterRoot = (content, id) => join(worldRoot(content, id), 'roster')
export const roleCastFolder = (id, roster) => universeId(id) === 'cyberpunk' ||
  (universeId(id) === 'farm-life' && roster && existsSync(join(roster, 'guest-cast'))) ? 'guest-cast' : 'enemies'
export const enemiesRoot = (content, id) => join(worldRoot(content, id), 'enemies')

function installedRoster(content, id) {
  const roster = rosterRoot(content, id)
  try {
    return lstatSync(worldRoot(content, id)).isDirectory() && lstatSync(roster).isDirectory()
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error
    return false
  }
}

export const canonicalWorkspace = work => Object.keys(universeFolders).some(id => installedRoster(work, id))

export function authoringWorkspace(content) {
  return canonicalWorkspace(content) ? content : legacyRosterRoot(content, '')
}

export function rosterSupportFile(roster, file) {
  const parent = dirname(roster)
  const canonical = basename(roster) === 'roster' && Object.values(universeFolders).includes(basename(parent))
  return join(canonical ? roster : parent, file)
}

export function rosterPath(work, id, ...parts) {
  if (canonicalWorkspace(work)) {
    const universe = universeId(id)
    if (!universe) throw new Error('Unknown authoring universe')
    return join(rosterRoot(work, universe), ...parts)
  }
  return join(work, id, ...parts)
}

export const actorAlbumAliasesFile = 'ranker/saved-links.json'

/** Resolve a stable identity or an existing asset key to its one actor directory. */
export function actorAlbumDirectory(roster, identityOrKey) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(identityOrKey)) throw new Error('Invalid actor identity or key.')
  const indexPath = join(roster, 'ranker', 'character-index.json')
  if (!existsSync(indexPath)) return join(roster, 'characters', identityOrKey)
  const index = JSON.parse(readFileSync(indexPath, 'utf8'))
  const members = [...(index.officialBoards ?? []).flatMap(board => board.members),
    ...(index.dlcBoards ?? []).flatMap(board => board.members), ...Object.values(index.roleAlbums ?? {}).flat()]
  const direct = members.find(member => member.identity === identityOrKey)
  const matches = direct ? [direct] : members.filter(member => member.key === identityOrKey)
  const folders = new Set(matches.map(member => member.folder))
  if (folders.size !== 1) throw new Error('Use one stable Ranker identity for this actor album.')
  const folder = folders.values().next().value
  if (!/^actors\/[a-z0-9][a-z0-9-]*$/.test(folder)) throw new Error('Actor album is outside the canonical directory.')
  return join(roster, folder)
}

export const questAlbumAliasesFile = 'cast/legacy-album-paths.json'
const oldQuestActor = /^(?:characters\/[a-z0-9][a-z0-9-]*|enemies\/(?:lieutenants\/)?cast\/tier-[1-9][0-9]*\/[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*)$/
const oldQuestSprites = /^(?:enemies\/(?:lieutenants\/)?)?categories\/character-sprites\/characters\/[a-z0-9][a-z0-9-]*$/

function questAlias(work, tail) {
  const length = [6, 5, 4, 3, 2].find(count => {
    if (tail.length <= count) return false
    const prefix = tail.slice(0, count).join('/')
    return oldQuestActor.test(prefix) || oldQuestSprites.test(prefix)
  })
  if (!length) return tail
  try {
    const pin = join(realpathSync(work), 'uma-quest', 'roster', questAlbumAliasesFile)
    if (!lstatSync(pin).isFile() || relative(pin, realpathSync(pin)) !== '') return tail
    const doc = JSON.parse(readFileSync(pin, 'utf8'))
    if (doc.schemaVersion !== 1 || doc.kind !== 'quest-album-path-aliases') return tail
    const key = tail.slice(0, length).join('/')
    const to = doc.paths?.[key]
    if (typeof to !== 'string' || !/^franchise-cast\/[a-z0-9][a-z0-9-]*(?:\/character-sprites)?$/.test(to) ||
        oldQuestSprites.test(key) !== to.endsWith('/character-sprites')) return tail
    return [...to.split('/'), ...tail.slice(length)]
  } catch { return tail }
}

const safeMovedPath = path => typeof path === 'string' && !ownerPrivatePath(path) &&
  path.split('/').every(part => part && !part.startsWith('.') && !/[\\:\x00-\x1f]/.test(part))

function archivedWorkspaceParts(work, head, tail) {
  if (ownerPrivatePath(tail.join('/'))) return
  const root = realpathSync(work)
  const registry = join(root, head, 'archive', 'moved-paths.json')
  if (!lstatSync(registry).isFile() || relative(registry, realpathSync(registry)) !== '') return
  const document = JSON.parse(readFileSync(registry, 'utf8'))
  if (document.schemaVersion !== 1 || document.kind !== 'authoring-archive-paths') return
  const paths = Object.entries(document.paths ?? {}).filter(([from, to]) =>
    safeMovedPath(from) && /^(?:work|roster)\//.test(from) &&
    safeMovedPath(to) && /^(?:archive\/(?:work|roster)\/|work\/)/.test(to))
  const requested = tail.join('/')
  if (paths.some(([, to]) => requested === to || requested.startsWith(to + '/'))) return [head, ...tail]
  if (tail[0] === 'archive') return
  const match = paths.filter(([from]) => requested === from || requested.startsWith(from + '/'))
    .sort(([a], [b]) => b.length - a.length)[0]
  if (match) return [head, ...(match[1] + requested.slice(match[0].length)).split('/')]
}

/** Keep saved review/media URLs working after the filesystem links are removed. */
export function workspaceFileParts(work, parts) {
  if (!canonicalWorkspace(work)) return parts
  const normalized = Object.hasOwn(universeFolders, parts[0]) && parts.length > 1
    ? [universeFolders[parts[0]], 'roster', ...parts.slice(1)] : parts
  const [head, ...tail] = normalized
  const world = Object.values(universeFolders).includes(head)
  if (world && tail[0] === 'roster' && (tail[1] === 'actors' || tail[1] === 'ranker' || tail[1] === 'README.md')) return normalized
  if (world && tail[0] === 'work' && tail[1] === 'outfit-reviews' && tail.length > 2) return normalized
  if (world && (tail[0] === 'work' || tail[0] === 'roster' || tail[0] === 'archive')) {
    try {
      const moved = archivedWorkspaceParts(work, head, tail)
      if (moved) return moved
    } catch { /* Workspaces with no archive retain their standard paths. */ }
    if (tail[0] === 'archive') return null
  }
  if (world && tail[0] === 'roster' && tail.length > 1) {
    const id = universeId(head)
    if (!id) return null
    const physicalRoster = rosterRoot(realpathSync(work), id)
    const file = join(physicalRoster, actorAlbumAliasesFile)
    try {
      if (lstatSync(file).isFile() && relative(file, realpathSync(file)) === '') {
        const registry = JSON.parse(readFileSync(file, 'utf8'))
        const parts = tail.slice(1)
        if (registry.schemaVersion === 1 && registry.kind === 'saved-character-album-links') {
          for (let length = Math.min(8, parts.length - 1); length >= 2; length--) {
            const key = parts.slice(0, length).join('/')
            const destination = registry.paths?.[key]
            if (typeof destination === 'string' && /^actors\/[a-z0-9][a-z0-9-]*(?:\/categories\/[a-z0-9][a-z0-9-]*|\/character-sprites)?$/.test(destination)) {
              return [head, 'roster', ...destination.split('/'), ...parts.slice(length)]
            }
          }
        }
      }
    } catch { /* Workspaces with earlier layouts retain their saved links. */ }
    if (head === 'uma-quest') return [head, 'roster', ...questAlias(work, tail.slice(1))]
    // Compatibility for saved URLs only. Character files live in the roster's guest cast.
    if (tail[1] === 'enemies' && roleCastFolder(head, physicalRoster) === 'guest-cast') {
      return [head, 'roster', 'guest-cast', ...tail.slice(2)]
    }
    return normalized
  }
  if (world && tail[0] === 'enemies' && tail[1] === 'authoring' &&
      (tail[2] === 'index.json' || /^[a-z0-9][a-z0-9-]*\.(outer|inner)\.(queen|herald-[1-3]|lieutenant-[1-5])$/.test(tail[2] ?? ''))) return normalized
  if (world && tail[0] === 'work' && tail[1] === 'expressions') {
    const [, , collection, actor, ...asset] = tail
    const file = asset.join('/')
    if (/^\d+$/.test(actor)) {
      if (collection === 'acting-references' && /^[a-z][a-z0-9-]*\/v\d{3,}\/[a-z][a-z0-9-]*\.png$/.test(file)) return normalized
      if (collection === 'character-intake' && /^v\d{3,}\/(review\.html|intake\.json)$/.test(file)) return normalized
    }
  }
  if (head === 'uma-quest' && tail[0] === 'work' && tail.length > 1) return normalized
  if (head === 'publication-flag.js' && !tail.length || world && tail.length === 1 && tail[0] === 'publication-flag.js') {
    return ['authoring', 'character-universes', 'publication-flag.js']
  }
  return null
}

/** Only serve the exact expected roster file, even if another content folder is reachable by a link. */
export function canonicalWorkspaceFile(work, file, baseRealpath, actual) {
  if (!inside(work, file) || !inside(baseRealpath, actual)) return false
  const tail = relative(work, file)
  const parts = tail.split(sep)
  const sharedFlag = parts.join('/') === 'authoring/character-universes/publication-flag.js'
  const safe = sharedFlag ? parts : workspaceFileParts(work, parts)
  return safe && relative(join(baseRealpath, ...safe), actual) === ''
}

/** Resolve the Farm splash workflow against the installed workspace. */
export function farmSplashWorkspace(content) {
  const roster = rosterRoot(content, 'farm-life')
  const work = join(worldRoot(content, 'farm-life'), 'work', 'splash-art')
  const earlier = join(content, 'authoring', 'splash-art', 'farm-life')
  const moved = existsSync(roster)
  return {
    roster: moved ? roster : legacyRosterRoot(content, 'farm-life'),
    studies: existsSync(work) || (moved && !existsSync(earlier)) ? work : earlier,
  }
}

function inside(root, file) {
  const tail = relative(root, file)
  return !isAbsolute(tail) && tail !== '..' && !tail.startsWith('..' + sep)
}

export function isRosterLink(content, link, id) {
  try {
    const target = join(realpathSync(content), universeFolders[id], 'roster')
    return lstatSync(link).isSymbolicLink() && relative(target, realpathSync(link)) === ''
  } catch { return false }
}

/** A legacy roster link may cross the authoring mount only to this exact world directory. */
export function relocatedRosterFile(content, base, file, actual, contentRealpath) {
  const old = legacyRosterRoot(content, '')
  if (!inside(old, base) || !inside(old, file)) return false
  const [id, ...parts] = relative(old, file).split(sep)
  if (!Object.hasOwn(universeFolders, id) || parts.length === 0) return false
  const approved = resolve(contentRealpath, universeFolders[id], 'roster', ...parts)
  return relative(approved, actual) === ''
}

/** Accept a direct roster or its verified, same-content compatibility link. */
export function verifiedRosterRoot(work, id, content) {
  const base = realpathSync(work)
  const link = rosterPath(base, id)
  const actual = realpathSync(link)
  if (relative(link, actual) === '') return actual
  if (relative(base, legacyRosterRoot(realpathSync(content), '')) === '' && isRosterLink(content, link, id)) return actual
  throw new Error('The roster redirects outside the expected Art workspace.')
}

export function rosterPathParts(content, work, actual) {
  const base = realpathSync(work)
  if (inside(base, actual) && relative(base, actual)) {
    const parts = relative(base, actual).split(sep)
    return canonicalWorkspace(work) && parts[1] !== 'roster' && !(parts[0] === 'uma-quest' && parts[1] === 'work')
      ? null : workspaceFileParts(work, parts)
  }
  const physicalContent = realpathSync(content)
  if (relative(base, legacyRosterRoot(physicalContent, '')) !== '') return null
  for (const id of Object.keys(universeFolders)) {
    const root = rosterRoot(physicalContent, id)
    if (inside(root, actual) && relative(root, actual) && isRosterLink(physicalContent, join(base, id), id)) {
      return [id, ...relative(root, actual).split(sep)]
    }
  }
  return null
}

export function rosterDirectories(content, authoring) {
  if (!existsSync(authoring)) return []
  if (canonicalWorkspace(authoring)) return Object.keys(universeFolders).filter(id => installedRoster(authoring, id)).sort()
  return readdirSync(authoring, { withFileTypes: true })
    .filter(entry => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name) &&
      (entry.isDirectory() || (Object.hasOwn(universeFolders, entry.name) &&
        isRosterLink(content, join(authoring, entry.name), entry.name))))
    .map(entry => entry.name).sort()
}
