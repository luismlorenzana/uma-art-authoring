import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pngSize } from './lib.js'
import { findApprovedQuestBase } from './quest-authoring.js'
import { albumIndexFile, isSafeAlbumFolder, rankedAlbums, safeAlbumId } from './ranker-album-data.js'
import { contentDestination, digest, hash, normalSourceFile, row } from './private-art.js'

const roles = { characters: 'uma', bosses: 'human', elves: 'elf', tieflings: 'devil', aasimar: 'angel' } as const
type Rows = Record<string, unknown>
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const slashes = (value: string) => value.split(sep).join('/')
const read = (root: string, path: string) => existsSync(path)
  ? row(JSON.parse(readFileSync(normalSourceFile(root, path), 'utf8').replace(/^\uFEFF/, ''))) : {}

/** Resolve the exact owner-approved Farm translation used for later authoring. */
export function approvedFarmTranslationBase(folder: string, actorId: string) {
  const active = read(folder, join(folder, 'active-study.json'))
  if (active.ownerApproved !== true) return undefined
  const version = active.activeVersion
  if (typeof version !== 'string' || !/^v\d+$/.test(version)) throw new Error('Invalid Farm base study version.')
  const dir = join(folder, version)
  const bases = rows(read(folder, join(dir, 'manifest.json')).fullBodyAssets).filter(asset => asset.baseline === true)
  if (!bases.length) return undefined
  if (bases.length > 1) throw new Error('Select one Farm translation baseline.')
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

/** Bootstraps all Farm role albums with links to normal source references and approval-pinned pilot silhouettes. */
export function prepareFarmSections({ work, dryRun = false, check = false }: { work: string; dryRun?: boolean; check?: boolean }) {
  work = realpathSync(work)
  const farm = realpathSync(join(work, 'farm-life')), cyber = realpathSync(join(work, 'cyberpunk'))
  const farmIndex = join(farm, 'cast', albumIndexFile)
  const own = read(farm, farmIndex), source = read(cyber, join(cyber, 'cast', albumIndexFile))
  const human = read(farm, join(farm, 'enemies/cast', albumIndexFile))
  for (const index of [own, source, human]) {
    if (index.kind !== 'ranker-albums' || index.schemaVersion !== 1) throw new Error('Prepare the ranked cast and Farm Humans before preparing Farm sections')
  }
  if (Number(own.revision) > Number(source.revision)) throw new Error('The source cast is older than the installed Farm ranking')
  const ownAlbums = row(own.albums), srcAlbums = row(source.albums)
  const nextAlbums = { ...ownAlbums }
  const changes = new Map<string, { previous?: string; data: string }>()
  const put = (file: string, value: unknown, createOnly = false) => {
    file = contentDestination(farm, file)
    const previous = existsSync(file) ? readFileSync(normalSourceFile(farm, file), 'utf8') : undefined
    if (createOnly && previous !== undefined) return
    const data = JSON.stringify(value, null, 2) + '\n'
    if (previous?.replace(/\r\n/g, '\n') !== data) changes.set(file, { previous, data })
  }
  const cache = new Map<string, Rows>()
  const sourceDoc = (file: string) => {
    if (!cache.has(file)) cache.set(file, read(cyber, file))
    return cache.get(file)!
  }

  const counts = []
  for (const type of rankedAlbums) {
    const origin = new Map(rows(srcAlbums[type]).map(member => [member.identity, member]))
    const current = rows(type === 'bosses' ? row(human.albums).bosses : ownAlbums[type])
    const previous = new Map(current.map(member => [member.identity, member]))
    const imported = type !== 'characters' && type !== 'bosses'
    const members: Rows[] = imported ? [...origin.values()].map(member => ({ ...member,
      folder: previous.get(member.identity)?.folder ?? member.folder,
    })) : current
    if (imported) for (const member of current) if (!origin.has(member.identity)) members.push({ ...member, tier: 'Unranked' })
    if (!members.length) throw new Error('An expected Farm album has no cast')
    const unique = new Set<string>()
    const summary = { role: roles[type], ranked: 0, unranked: 0, originals: 0, pilotBases: 0, pendingPilot: 0 }
    for (const member of members) {
      if (!safeAlbumId(member.identity) || !safeAlbumId(member.key) || typeof member.name !== 'string' || !isSafeAlbumFolder(member.folder, type) ||
          unique.has(member.identity)) throw new Error('A Farm album has an invalid or duplicate cast member')
      unique.add(member.identity)
      summary[member.tier === 'Unranked' ? 'unranked' : 'ranked']++
      const folder = join(farm, String(member.folder)), file = join(folder, 'character.json')
      const resident = read(farm, file), sourceMember = origin.get(member.identity)
      if (resident.id !== undefined && resident.id !== member.identity) throw new Error('A Farm character folder already belongs to another actor')
      const references: Rows[] = []
      if (sourceMember) {
        if (!isSafeAlbumFolder(sourceMember.folder, type)) throw new Error('Invalid Cyberpunk actor folder')
        const location = join(cyber, String(sourceMember.folder)), record = sourceDoc(join(location, 'character.json'))
        if (record.id !== member.identity) throw new Error('The Farm reference belongs to another actor')
        const original = rows(record.references).find(ref => ref.kind === 'art' && typeof ref.file === 'string' && /^[a-f0-9]{64}$/.test(String(ref.sha256)))
        if (original) {
          const image = normalSourceFile(cyber, resolve(location, String(original.file)))
          const bytes = readFileSync(image)
          if (!/\.(png|webp|jpe?g|avif)$/i.test(image) || digest(bytes) !== original.sha256) throw new Error('An original Farm reference differs from its checksum')
          references.push({ kind: 'original-art', file: slashes(relative(folder, image)), sha256: original.sha256 })
          summary.originals++
        }
        const role = type === 'characters' ? 'uma' : type === 'bosses' ? 'human' : 'elf'
        const pilot = findApprovedQuestBase(work, 'cyberpunk', role, member.identity, member.name, location, sourceDoc)
        if (pilot) {
          references.unshift({ kind: 'cyberpunk-base', file: slashes(relative(folder, pilot.file)),
            sha256: pilot.sha256, width: pilot.width, height: pilot.height, sourceAssetId: pilot.id })
          summary.pilotBases++
        } else summary.pendingPilot++
      } else summary.pendingPilot++

      const identityRef = references[0]
      if (imported) put(file, { schemaVersion: 1, kind: 'enemy-cast-character', game: 'farm-life', app: 'lieutenants',
        role: 'lieutenant', species: roles[type], id: member.identity, name: member.name,
        references: identityRef ? [{ ...identityRef, kind: 'art' }] : [],
      }, true)
      put(join(folder, 'farm-authoring-inputs.json'), { schemaVersion: 1, kind: 'farm-authoring-inputs',
        actorId: member.identity, role: roles[type], references })

      const categoryRoot = type === 'characters' ? farm : join(farm, type === 'bosses' ? 'enemies' : 'enemies/lieutenants')
      for (const [section, home, field] of [
        ['base-art', folder, 'fullBodyAssets'],
        ['expressions', join(folder, 'dialogue-portraits'), 'assets'],
        ['splash-art', join(folder, 'splash-art'), 'assets'],
        ['sprites', join(categoryRoot, 'categories/character-sprites/characters', type === 'characters' ? member.key : member.identity), 'fullBodyAssets'],
      ] as const) {
        const pointer = join(home, 'active-study.json')
        if (existsSync(pointer)) continue
        // A section with independent versions already has an authoring history. Its selection stays with its author.
        if (existsSync(home) && readDirectoryHasVersions(home)) continue
        put(pointer, { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false }, true)
        put(join(home, 'v001/manifest.json'), { schemaVersion: 1, section, characterNames: { [member.key]: member.name },
          [field]: [], ...(section === 'expressions' ? { faces: [] } : {}),
        }, true)
      }
    }
    if (imported) nextAlbums[type] = members
    counts.push(summary)
  }

  put(farmIndex, { ...own, albums: nextAlbums })
  if (check && changes.size) throw new Error(`Farm album sections need ${changes.size} preparation updates`)
  if (!dryRun && !check) for (const [file, change] of changes) {
    mkdirSync(dirname(file), { recursive: true })
    if (change.previous === undefined) writeFileSync(file, change.data, { flag: 'wx' })
    else {
      const staged = file + '.' + randomUUID() + '.tmp'
      try {
        writeFileSync(staged, change.data, { flag: 'wx' })
        if (readFileSync(file, 'utf8') !== change.previous) throw new Error('A Farm album changed during preparation. Run the bootstrap again.')
        renameSync(staged, file)
      } finally { rmSync(staged, { force: true }) }
    }
  }
  return { roles: counts, changedFiles: changes.size, copiedImages: 0 }
}

function readDirectoryHasVersions(home: string) {
  return readdirSync(home, { withFileTypes: true }).some(item => item.isDirectory() && /^v\d+$/.test(item.name))
}
