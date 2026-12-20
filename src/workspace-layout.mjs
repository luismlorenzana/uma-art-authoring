import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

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

/** Keep saved review/media URLs working after the filesystem links are removed. */
export function workspaceFileParts(work, parts) {
  if (!canonicalWorkspace(work)) return parts
  const normalized = Object.hasOwn(universeFolders, parts[0]) && parts.length > 1
    ? [universeFolders[parts[0]], 'roster', ...parts.slice(1)] : parts
  const [head, ...tail] = normalized
  const world = Object.values(universeFolders).includes(head)
  if (world && tail[0] === 'roster' && tail.length > 1) {
    return head === 'uma-quest' ? [head, 'roster', ...questAlias(work, tail.slice(1))] : normalized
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
