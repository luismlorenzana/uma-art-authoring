import { rosterPath } from './workspace-layout.mjs'
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { pngSize } from './lib.js'
import { albumIndexPath, normalizeAlbumIndex, isSafeAlbumFolder, rankedAlbums, safeAlbumId } from './ranker-album-data.js'
import { contentDestination, digest, hash, normalSourceFile, row } from './private-art.js'

const roles = { characters: 'uma', bosses: 'human', elves: 'elf', tieflings: 'devil', aasimar: 'angel' } as const
type Rows = Record<string, unknown>
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const read = (root: string, path: string) => existsSync(path)
  ? row(JSON.parse(readFileSync(normalSourceFile(root, path), 'utf8').replace(/^\uFEFF/, ''))) : {}

/** Resolve the exact owner-approved Farm translation used for later authoring. */
export function approvedFarmTranslationBase(folder: string, actorId: string) {
  const active = read(folder, join(folder, 'active-study.json'))
  if (active.ownerApproved !== true) return undefined
  const version = active.activeVersion
  if (typeof version !== 'string' || !/^v\d+$/.test(version)) throw new Error('Invalid Farm base study version.')
  const dir = join(folder, version)
  const bases = rows(read(folder, join(dir, 'manifest.json')).fullBodyAssets)
    .filter(asset => asset.outfit === 'spring' && asset.baseline === true)
  if (!bases.length) return undefined
  if (bases.length > 1) throw new Error('Select one Farm Spring translation baseline.')
  const { id, outfit, image, sha256, width, height, unitId, approval } = bases[0]!
  const verdict = approval === undefined ? {} : row(approval)
  if (unitId !== actorId || !safeAlbumId(id) || !safeAlbumId(outfit) || !hash(sha256) ||
      verdict.status !== 'approved' || verdict.by !== 'owner' || verdict.sha256 !== sha256 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(String(verdict.on)) ||
      typeof image !== 'string' || isAbsolute(image) || image.includes(':') || !/\.png$/i.test(image)) {
    throw new Error('The Farm baseline needs a dated owner approval for this actor and exact image.')
  }
  const file = resolve(dir, image)
  const bytes = readFileSync(normalSourceFile(folder, file)), size = pngSize(bytes)
  if (!size?.width || !size.height || size.width !== width || size.height !== height || digest(bytes) !== sha256) {
    throw new Error('The approved Farm baseline differs from its recorded PNG dimensions or SHA-256.')
  }
  return { version, id, outfit, file, sha256, ...size }
}

/** Prepare missing versioned studies from the installed Farm Ranker index. */
export function prepareFarmSections({ work, dryRun = false, check = false }: { work: string; dryRun?: boolean; check?: boolean }) {
  const farm = realpathSync(rosterPath(work, 'farm-life'))
  const index = normalizeAlbumIndex(read(farm, albumIndexPath(farm)))
  if (index.kind !== 'ranker-albums' || index.schemaVersion !== 1) throw new Error('Install the Farm Ranker albums first.')
  const changes = new Map<string, string>()
  const put = (file: string, value: unknown) => {
    file = contentDestination(farm, file)
    if (!existsSync(file)) changes.set(file, typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n')
  }
  const stable = index.actorLayout === 'stable-id'
  const official = rows(index.officialBoards).flatMap(board => rows(board.members))
  if (stable && official.length !== 200) throw new Error('Install the complete official Farm roster first.')
  const counts = (stable ? ['characters'] as const : rankedAlbums).map(type => {
    const members = stable ? official : rows(row(index.albums)[type])
    if (!members.length) throw new Error('An expected Farm album has no cast.')
    const unique = new Set<string>()
    for (const member of members) {
      if (!safeAlbumId(member.identity) || !safeAlbumId(member.key) || typeof member.name !== 'string' ||
          !isSafeAlbumFolder(member.folder, type) || unique.has(member.identity)) throw new Error('Invalid or duplicate Farm cast entry.')
      unique.add(member.identity)
      const folder = join(farm, String(member.folder))
      if (read(farm, join(folder, 'character.json')).id !== member.identity) throw new Error('A Farm album points to another identity.')
      const categoryRoot = type === 'characters' ? farm : join(farm, type === 'bosses' ? 'enemies' : 'enemies/lieutenants')
      put(join(folder, 'dialogue-portraits/emotes/brief.md'),
        '# Facial Expressions\n\nUse the approved Farm identity baseline and the Face-relative Balanced workflow in docs/workflows/face-emotes.md. Save one set in a fresh vNNN folder and register the exact owner selections in index.json.\n')
      for (const [section, home, field] of [
        ['base-art', folder, 'fullBodyAssets'],
        ['splash-art', join(folder, 'splash-art'), 'assets'],
        ['sprites', stable ? join(folder, 'categories/character-sprites') :
          join(categoryRoot, 'categories/character-sprites/characters', type === 'characters' ? member.key : member.identity), 'fullBodyAssets'],
      ] as const) {
        const pointer = join(home, 'active-study.json')
        if (existsSync(pointer) || readDirectoryHasVersions(home)) continue
        put(pointer, { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false })
        put(join(home, 'v001/manifest.json'), { schemaVersion: 1, section, characterNames: { [member.key]: member.name }, [field]: [] })
      }
    }
    return { role: stable ? 'official' : roles[type], ranked: members.filter(member => member.tier !== 'Unranked').length,
      unranked: members.filter(member => member.tier === 'Unranked').length }
  })
  if (check && changes.size) throw new Error('Farm album sections need ' + changes.size + ' preparation updates')
  if (!dryRun && !check) for (const [file, data] of changes) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, data, { flag: 'wx' })
  }
  return { roles: counts, changedFiles: changes.size, copiedImages: 0 }
}

function readDirectoryHasVersions(home: string) {
  return existsSync(home) && readdirSync(home, { withFileTypes: true }).some(item => item.isDirectory() && /^v\d+$/.test(item.name))
}
