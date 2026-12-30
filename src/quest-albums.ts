import { rosterPath } from './workspace-layout.mjs'
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { entries, franchiseGalleryBoards, universes, type Entry, type Mounts } from './gallery-data.js'
import { pngSize } from './lib.js'
import { contentDestination, digest, jsonFile, normalSourceFile, row } from './private-art.js'
import { albumIndexPath, normalizeAlbumIndex } from './ranker-album-data.js'
import { baseCatalog, type PublishedBase } from './gallery-published.js'

const records = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''
const doc = (file: string) => existsSync(file) ? row(jsonFile(file)) : {}
const slashed = (file: string) => file.split(sep).join('/')
interface Base { id: string; outfit: string; file: string; sha256: string; width: number; height: number }

function approvedBases(entry: Entry, actorId: string, published: PublishedBase[]): Base[] {
  const pointer = doc(join(entry.folder, 'active-study.json')), version = text(pointer.activeVersion)
  if (!version) return []
  if (!/^v\d+$/.test(version)) throw new Error('Invalid Quest base-study pointer.')
  const versionFolder = join(entry.folder, version), manifest = doc(join(versionFolder, 'manifest.json'))
  return records(manifest.fullBodyAssets).flatMap(asset => {
    const approval = row(asset.approval ?? {})
    // An older study can retire the exact Spring plate still selected by Platform.
    const publishedSpring = asset.outfit === 'spring' && approval.status === 'retired' &&
      asset.characterKey === actorId && published.some(look => look.outfit === 'spring' && look.sha256 === asset.sha256)
    if (!publishedSpring && (approval.status !== 'approved' || approval.by !== 'owner')) return []
    if (!/^[a-f0-9]{64}$/.test(text(asset.sha256)) || !text(asset.id) || !text(asset.outfit)) throw new Error('An approved Quest base has incomplete metadata.')
    const file = normalSourceFile(entry.folder, join(versionFolder, text(asset.image))), bytes = readFileSync(file), size = pngSize(bytes)
    if (digest(bytes) !== asset.sha256 || size?.width !== asset.width || size?.height !== asset.height) throw new Error('An approved Quest base changed; no album files were written.')
    return [{ id: text(asset.id), outfit: text(asset.outfit), file, sha256: text(asset.sha256), width: Number(asset.width), height: Number(asset.height) }]
  })
}

/** Metadata only. Never copies a base or expression, changes an approval, or opens an owner-private variant. */
export function prepareQuestAlbums(options: { work: string; dryRun?: boolean; check?: boolean; dlc1?: boolean; dlc?: number | 'all' }) {
  const universe = universes.find(item => item.slug === 'high-fantasy')!
  const work = realpathSync(options.work), mounts: Mounts = { work, art: '', enemy: '' }, root = rosterPath(work, universe.slug)
  const proposed = new Map<string, string>()
  const published = baseCatalog(join(work, 'published', 'art'), universe.slug)?.albums ?? {}
  const index = normalizeAlbumIndex(doc(albumIndexPath(root)))
  const stable = index.actorLayout === 'stable-id'
  const clean = stable || index.questLayout === 'franchise-cast'
  const dlc = options.dlc ?? (options.dlc1 ? 1 : undefined)
  if (dlc !== undefined && !clean) throw new Error('Install the canonical Quest album layout before preparing DLC 1.')
  let actors = 0, ready = 0, baseCount = 0
  const put = (file: string, value: unknown, freshOnly = false) => {
    file = contentDestination(root, file)
    if (freshOnly && existsSync(file)) return
    const next = typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n'
    if (!existsSync(file) || readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== next) proposed.set(file, next)
  }
  const boards = franchiseGalleryBoards(mounts, universe, dlc !== undefined).flatMap(board => board.members)
  const franchise = dlc === 'all' ? boards.filter(member => /^DLC [1-4]$/.test(member.tierLabel ?? ''))
    : dlc !== undefined ? boards.filter(member => member.tierLabel ? member.tierLabel === 'DLC ' + dlc : member.tier === 'T' + (dlc + (stable ? 4 : 5))) : boards
  if (!franchise.length) throw new Error('Prepare the Quest franchise boards before preparing albums.')
  for (const entry of franchise) {
    actors++
    const identity = row(jsonFile(normalSourceFile(root, join(entry.folder, 'character.json'))))
    if (!['string', 'number'].includes(typeof identity.id) || !String(identity.id)) throw new Error('A Quest actor identity is missing.')
    const actorId = String(identity.id)
    const bases = approvedBases(entry, actorId, published[actorId] ?? [])
    if (bases.length) ready++
    baseCount += bases.length
    const sections = [
      { id: 'expressions', label: 'Expressions', folder: join(entry.folder, 'dialogue-portraits'), field: 'assets' },
      { id: 'splash', label: 'Splash Art', folder: join(entry.folder, 'splash-art'), field: 'assets' },
    ]
    for (const section of sections) {
      const emotes = section.id === 'expressions'
      if (!emotes) {
        const versions = existsSync(section.folder) ? readdirSync(section.folder, { withFileTypes: true }).filter(item => item.isDirectory() && /^v\d+$/.test(item.name)).map(item => item.name).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1))) : []
        const pointer = doc(join(section.folder, 'active-study.json')), version = text(pointer.activeVersion) || versions[0] || 'v001'
        if (!/^v\d+$/.test(version)) throw new Error('Invalid existing Quest album pointer.')
        put(join(section.folder, 'active-study.json'), { schemaVersion: 1, activeVersion: version, ownerApproved: false }, true)
        put(join(section.folder, version, 'manifest.json'), {
          schemaVersion: 1, section: section.id,
          characterNames: { [entry.key]: entry.name }, [section.field]: [],
        }, true)
      }
      const sectionBases = emotes ? bases.filter(base => base.outfit === 'spring') : bases
      const inputs = {
        schemaVersion: 1, kind: 'quest-album-inputs', section: section.id, actorId: String(identity.id),
        identityFile: slashed(relative(section.folder, join(entry.folder, 'character.json'))),
        status: sectionBases.length ? 'approved-quest-base-ready' : 'awaiting-approved-quest-base',
        bases: sectionBases.map(base => ({ id: base.id, outfit: base.outfit, image: slashed(relative(section.folder, base.file)), sha256: base.sha256, width: base.width, height: base.height })),
      }
      const inputFile = join(section.folder, 'inputs.json'), previous = doc(inputFile)
      if (Object.keys(previous).length && previous.kind !== 'quest-album-inputs') throw new Error('An existing album input document has a different format; it was preserved.')
      put(inputFile, inputs)
      const briefFolder = emotes ? join(section.folder, 'emotes') : section.folder
      const identityLink = slashed(relative(briefFolder, join(entry.folder, 'character.json')))
      const instructions = emotes
        ? 'Use the approved Quest Spring plate pinned in [inputs.json](../inputs.json). Follow the Face-relative Balanced workflow in docs/workflows/face-emotes.md. Save one set of 11 Spring expressions in a fresh vNNN folder and register the exact owner selections in index.json.'
        : 'Use the approved Quest outfit bases pinned in inputs.json. If none is approved yet, keep this section pending until the owner approves an outfit from this Quest album. Save new work under fresh vNNN versions. Read docs/workflows/uma-quest.md in the Art repo for the manifest format.'
      put(join(briefFolder, 'brief.md'), `# ${entry.name} · ${section.label}\n\n[Character identity](${identityLink})\n\n${instructions}\n\nKeep existing selections and exact approvals. Keep actual prompts and exact source/output hashes with the normal study. Owner-private variants and their prompts remain off-limits.\n`, true)
    }
  }
  if (options.check && proposed.size) throw new Error(`Quest albums need ${proposed.size} preparation updates; nothing was written.`)
  if (!options.check && !options.dryRun) for (const [file, value] of proposed) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, value) }
  return { actors, sectionsPerActor: 2, approvedQuestCharacters: ready, approvedQuestBases: baseCount, pendingQuestCharacters: actors - ready, changedFiles: proposed.size, copiedImages: 0 }
}
