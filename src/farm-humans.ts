import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { albumIndexFile, isMainAlbumTier, isSafeAlbumFolder, safeAlbumId, type AlbumMember, type RankerAlbumIndex } from './ranker-album-data.js'
import { findApprovedQuestBase } from './quest-authoring.js'
import { contentDestination, digest, normalSourceFile, row } from './private-art.js'

type Doc = Record<string, unknown>
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const asPath = (path: string) => path.split(sep).join('/')
const encode = (value: unknown) => JSON.stringify(value, null, 2) + '\n'

function read(root: string, file: string) {
  return row(JSON.parse(readFileSync(normalSourceFile(root, file), 'utf8').replace(/^\uFEFF/, '')))
}

function bossIndex(root: string, file: string) {
  const index = read(root, file)
  if (index.kind !== 'ranker-albums' || index.schemaVersion !== 1 ||
      typeof index.revision !== 'number' || !Number.isSafeInteger(index.revision) ||
      typeof index.publishedAt !== 'string') throw new Error('Expected a valid Human rank index.')
  const members = new Map<string, AlbumMember>(), paths = new Set<string>()
  for (const data of rows(row(index.albums).bosses)) {
    const { identity, key, name, folder, tier, spot, opponent } = data
    if (!safeAlbumId(identity) || !safeAlbumId(key) || typeof name !== 'string' || !name ||
        !isSafeAlbumFolder(folder, 'bosses') || typeof tier !== 'string' ||
        (tier !== 'Unranked' && !isMainAlbumTier(tier)) ||
        members.has(identity) || paths.has(String(folder))) throw new Error('Invalid or duplicate Human album member.')
    paths.add(String(folder))
    members.set(identity, { identity, key, name, folder: String(folder), tier,
      ...(typeof spot === 'number' ? { spot } : {}), ...(typeof opponent === 'string' ? { opponent } : {}) })
  }
  if (!members.size) throw new Error('The Human rank index is empty.')
  return { revision: index.revision, publishedAt: index.publishedAt, members }
}

/** Populate Farm's separate experimental album with local links to both sources. */
export function prepareFarmHumans({ work, dryRun = false, check = false }: { work: string; dryRun?: boolean; check?: boolean }) {
  work = realpathSync(work)
  const source = join(work, 'cyberpunk'), farm = join(work, 'farm-life')
  const origin = bossIndex(source, join(source, 'cast', albumIndexFile))
  const indexFile = contentDestination(farm, join(farm, 'enemies', 'cast', albumIndexFile))
  const previous = existsSync(indexFile) ? bossIndex(farm, indexFile) : undefined
  if (previous && previous.revision > origin.revision) throw new Error('The Cyberpunk rank index is older than the installed Farm album.')
  const roster: AlbumMember[] = [], changes = new Map<string, { before?: string; after: string }>()
  const cache = new Map<string, Doc>()
  const sourceDoc = (file: string) => {
    const cached = cache.get(file)
    if (cached) return cached
    const doc = read(source, file)
    cache.set(file, doc)
    return doc
  }
  const put = (path: string, value: unknown, onlyIfNew = false) => {
    const file = contentDestination(farm, path)
    const before = existsSync(file) ? readFileSync(normalSourceFile(farm, file), 'utf8') : undefined
    const after = typeof value === 'string' ? value : encode(value)
    if ((!onlyIfNew || before === undefined) && before?.replace(/\r\n/g, '\n') !== after) changes.set(file, { before, after })
  }
  let newActors = 0
  for (const member of origin.members.values()) {
    const sourceFolder = join(source, member.folder)
    const record = sourceDoc(join(sourceFolder, 'character.json'))
    if (record.id !== member.identity) throw new Error('Original reference belongs to a different Human identity.')
    const original = rows(record.references).find(ref => ref.kind === 'art')
    if (!original || typeof original.file !== 'string' || !/\.(?:png|webp|jpe?g|avif)$/i.test(extname(original.file))) {
      throw new Error('A Human is missing the original full-body reference.')
    }
    const originalFile = normalSourceFile(source, resolve(sourceFolder, original.file))
    const bytes = readFileSync(originalFile)
    if (digest(bytes) !== original.sha256 || (typeof original.bytes === 'number' && original.bytes !== bytes.length)) {
      throw new Error('An original Human reference differs from its checksum.')
    }
    const base = findApprovedQuestBase(work, 'cyberpunk', 'human', member.identity, member.name, sourceFolder, sourceDoc)
    if (!base) throw new Error('A Human is missing an approved Cyberpunk pilot suit.')

    const folder = previous?.members.get(member.identity)?.folder ?? member.folder
    const actorFolder = contentDestination(farm, join(farm, folder))
    const file = join(actorFolder, 'character.json')
    const current = existsSync(file) ? read(farm, file) : {}
    if (current.id !== undefined && current.id !== member.identity) throw new Error('A Farm folder already belongs to another identity.')
    const references = [
      { kind: 'art', file: asPath(relative(actorFolder, base.file)), sha256: base.sha256,
        width: base.width, height: base.height, sourceUniverse: 'cyberpunk', sourceAssetId: base.id },
      { kind: 'original-art', file: asPath(relative(actorFolder, originalFile)), sha256: original.sha256, bytes: bytes.length },
    ]
    const retained = rows(current.references).filter(ref => !references.some(next => ref.file === next.file && ref.sha256 === next.sha256))
      .map(ref => ref.kind === 'art' || ref.kind === 'original-art' ? { ...ref, kind: 'legacy-art' } : ref)
    const name = typeof current.name === 'string' && current.name ? current.name : member.name
    if (!current.id) newActors++
    put(file, {
      ...current, schemaVersion: 1, kind: 'enemy-cast-character', game: 'farm-life', app: 'bosses', role: 'boss',
      species: 'human', id: member.identity, name, references: [...references, ...retained],
      authoringBase: { universe: 'cyberpunk', actorId: member.identity, imageId: base.id, sha256: base.sha256 },
    })
    put(join(actorFolder, 'brief.md'),
      '# ' + name + '\n\nStart with the approved Cyberpunk pilot suit and the original full-body reference linked in character.json. Use both for identity when designing an experimental Farm look. Save new work in versioned Farm studies for owner review.\n', true)
    put(join(actorFolder, 'active-study.json'), { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false }, true)
    put(join(actorFolder, 'v001', 'manifest.json'), { schemaVersion: 1, characterNames: { [member.key]: name }, fullBodyAssets: [] }, true)
    roster.push({ ...member, name, folder })
  }
  for (const old of previous?.members.values() ?? []) {
    if (!origin.members.has(old.identity)) roster.push({ ...old, tier: 'Unranked' })
  }
  if (new Set(roster.map(member => member.folder.toLowerCase())).size !== roster.length) {
    throw new Error('Two Farm Humans would share an authoring folder.')
  }
  const index: RankerAlbumIndex = {
    schemaVersion: 1, kind: 'ranker-albums', revision: origin.revision, publishedAt: origin.publishedAt, albums: { bosses: roster },
  }
  put(indexFile, index)

  if (check && changes.size) throw new Error('The Farm Human Umas album needs preparation in ' + changes.size + ' files.')
  if (!dryRun && !check) for (const [file, { before, after }] of changes) {
    mkdirSync(dirname(file), { recursive: true })
    if (before === undefined) {
      writeFileSync(file, after, { flag: 'wx' })
    } else {
      const staged = file + '.' + randomUUID() + '.tmp'
      try {
        writeFileSync(staged, after, { flag: 'wx' })
        if (readFileSync(file, 'utf8') !== before) throw new Error('A Farm record changed during preparation. Run again.')
        renameSync(staged, file)
      } finally { rmSync(staged, { force: true }) }
    }
  }
  const ranked = roster.filter(member => member.tier !== 'Unranked').length
  return { ranked, unranked: roster.length - ranked, sourcePairs: origin.members.size, newActors, changedFiles: changes.size, copiedImages: 0 }
}
