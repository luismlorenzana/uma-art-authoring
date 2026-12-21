import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { contentDestination, digest, jsonFile, normalSourceFile } from './private-art.js'
import { content } from '../paths.mjs'
import { universeFolders, verifiedRosterRoot } from './workspace-layout.mjs'
import { crossWorldReference, originalReferenceLibrary, originalReferences, type ReferencePick } from './original-references.js'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { franchiseTierBoards } from './franchise-tiers.js'
import {
  actorAlbumFolder, albumIndexPath, canonicalAlbumIndex, isOfficialTier, isSafeAlbumFolder, normalizeAlbumIndex,
  renderRosterChecklist, safeAlbumId, type AlbumMember, type FranchiseBoardMember, type RankerAlbumIndex,
} from './ranker-album-data.js'

type Row = Record<string, unknown>
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const rows = (raw: unknown): Row[] => Array.isArray(raw) ? raw.map(row) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''
const doc = (path: string) => existsSync(path) ? row(jsonFile(path)) : {}
const encode = (value: unknown) => JSON.stringify(value, null, 2) + '\n'

/** The revision, date and named bands of a finalized Ranker export. The boards come from franchiseTierBoards. */
export function rankerRelease(plan: unknown) {
  const canon = row(row(plan).rankerCanon)
  if (canon.schemaVersion !== 1 || !Number.isSafeInteger(canon.revision) || Number(canon.revision) < 1 ||
      !Number.isFinite(Date.parse(text(canon.publishedAt)))) throw new Error('Use a finalized Ranker plan with rankerCanon schema 1.')
  const bands = new Map<string, { kind: 'tier' | 'dlc'; label: string }>()
  for (const band of rows(canon.rankBands)) {
    const id = text(band.id), label = text(band.label), kind = band.kind
    if (!/^T(?:[1-9]|10)$/.test(id) || !label || (kind !== 'tier' && kind !== 'dlc') || bands.has(id)) {
      throw new Error('Duplicate or invalid Ranker band.')
    }
    bands.set(id, { kind, label })
  }
  if (![...bands.values()].some(band => band.kind === 'tier')) throw new Error('The Ranker export needs official tiers.')
  return { revision: Number(canon.revision), publishedAt: text(canon.publishedAt), bands }
}

function normal(path: string) {
  if (ownerPrivatePath(path) || /(?:^|[\\/])art-private(?:[\\/]|$)/i.test(path)) throw new Error('Path is outside normal art authoring.')
  return path
}

function characterRecord(root: string, folder: string) {
  const file = normal(join(root, folder, 'character.json'))
  return existsSync(file) ? row(jsonFile(normal(normalSourceFile(root, file)))) : {}
}

type Universe = 'farm-life' | 'cyberpunk' | 'high-fantasy'
const universes: readonly Universe[] = ['farm-life', 'cyberpunk', 'high-fantasy']
export const isRankerUniverse = (value: string): value is Universe => universes.some(universe => universe === value)

export function installedRankerIndex(root: string): RankerAlbumIndex | undefined {
  const index = normalizeAlbumIndex(doc(albumIndexPath(root)))
  if (index.kind === 'ranker-albums' && index.schemaVersion === 1) return index as unknown as RankerAlbumIndex
}

const briefs: Readonly<Record<Universe, string>> = {
  'farm-life': 'Use the shared Ranker originals in Base Art. Author the Farm Spring base first and use its approval as a reference for this album.\n',
  cyberpunk: 'Use the shared Ranker references in Base Art. Save authored versions in this album.\n',
  'high-fantasy': 'Use docs/workflows/uma-quest.md. Pin the wearer’s original references and approved Farm Spring base.\n',
}

interface Options {
  work: string
  plan: unknown
  master: string[]
  ranker: string
  universe?: Universe
  /** Only refresh each character's original references. Placements stay as installed. */
  referencesOnly?: boolean
  dryRun?: boolean
  check?: boolean
}

/** Place every character of the five Ranker boards in one album each, filed by stable identity. */
export function prepareRankerAlbums(options: Options) {
  const { revision, publishedAt, bands } = rankerRelease(options.plan)
  const { boards, release } = franchiseTierBoards(options.plan)
  if (!options.referencesOnly && boards.length !== 5) throw new Error('Use a published Ranker plan with all five franchise boards.')
  const work = realpathSync(options.work)
  const library = originalReferenceLibrary(normal(options.ranker), options.master.map(normal))
  const operatorArt = new Map(rows(doc(normal(join(options.ranker, 'imports', 'arknights.json'))).units)
    .filter(unit => /^ak-endfield-[a-z0-9-]+$/.test(text(unit.id)))
    .map(unit => [text(unit.id), text(row(unit.images).splash)]))
  const withArt = <T extends { id: string; art: string }>(pick: T): T => ({ ...pick, art: operatorArt.get(pick.id) || pick.art })
  const candidates = new Map<string, ReferencePick>()
  for (const pick of boards.flatMap(board => board.tiers.flatMap(tier => tier.picks))) {
    candidates.set(pick.id, withArt(pick))
    if (!pick.outfitId) candidates.set(pick.identity, withArt(pick))
  }
  const planned = new Map<string, { before?: Buffer; after: Buffer }>()
  const report = []
  for (const universe of options.universe ? [options.universe] : universes) {
    const root = verifiedRosterRoot(work, universe, content)
    const stage = (file: string, after: Buffer, createOnly = false) => {
      file = contentDestination(root, normal(file))
      const before = existsSync(file) ? readFileSync(normalSourceFile(root, file)) : undefined
      if (!before?.equals(after) && !(createOnly && before)) planned.set(file, { before, after })
    }
    const put = (file: string, value: unknown, createOnly = false) =>
      stage(file, Buffer.from(typeof value === 'string' ? value : encode(value)), createOnly)
    const putImage = (file: string, bytes: Buffer) => {
      const image = contentDestination(root, file)
      if (existsSync(image) && digest(readFileSync(normalSourceFile(root, image))) !== digest(bytes)) {
        throw new Error('A local reference differs from its pinned checksum.')
      }
      stage(image, bytes, true)
    }
    const prior = installedRankerIndex(root)
    if (!prior || prior.actorLayout !== 'stable-id') throw new Error('Install the Ranker album index before refreshing it.')
    if (!options.referencesOnly && Math.max(prior.revision, prior.franchiseRevision ?? 0) > revision) {
      throw new Error('The supplied Ranker revision predates the installed albums.')
    }

    const references = (member: AlbumMember, pick?: ReferencePick) => {
      if (!safeAlbumId(member.identity) || !isSafeAlbumFolder(member.folder, 'franchise', member.identity)) throw new Error('Invalid normal album entry.')
      const record = characterRecord(root, member.folder)
      if (record.id && record.id !== member.identity) throw new Error('A character album belongs to another identity.')
      const outfit = typeof record.outfitId === 'number' ? record.outfitId : null
      const source = pick ?? (outfit ? candidates.get(String(outfit)) ?? { id: String(outfit), outfitId: outfit, art: '', face: '' }
        : candidates.get(member.identity))
      const refs = originalReferences({ root, folder: contentDestination(root, join(root, member.folder)), current: record.references,
        pick: source, library, putImage })
      const next: Row = { ...record, schemaVersion: 1, id: member.identity, name: member.name, key: member.key, references: refs.references }
      if (crossWorldReference(row(next.authoringBase)) && universe !== 'cyberpunk') delete next.authoringBase
      if (universe === 'farm-life') put(join(root, member.folder, 'farm-authoring-inputs.json'), {
        schemaVersion: 1, kind: 'farm-authoring-inputs', actorId: member.identity,
        references: [refs.body && { ...refs.body, kind: 'original-art' }, refs.face && { ...refs.face, kind: 'original-profile' }].filter(Boolean),
      })
      return { next, body: refs.body, face: refs.face }
    }

    const installed = new Map(prior.albums.characters!.map(member => [member.identity, member]))
    if (options.referencesOnly) {
      const missing = { bodies: 0, profiles: 0 }
      for (const member of installed.values()) {
        const { next, body, face } = references(member)
        if (!body) missing.bodies++
        if (!face) missing.profiles++
        if (universe !== 'cyberpunk') put(join(root, member.folder, 'character.json'), next)
      }
      report.push({ universe, revision: prior.franchiseRevision ?? prior.revision, characters: installed.size, missing })
      continue
    }

    const open = (candidate: ReferencePick & { identity: string; name: string; source: string }, dlc: boolean, where: string): AlbumMember => {
      const member = { identity: candidate.identity, key: candidate.identity, name: candidate.name, folder: actorAlbumFolder(candidate.identity), tier: '' }
      const home = join(root, member.folder), existing = characterRecord(root, member.folder)
      if (existing.id && existing.id !== member.identity) throw new Error('A character album belongs to another identity.')
      const originals = { art: library('art', candidate), face: library('face', candidate) }
      if (dlc && (!originals.art || !originals.face)) throw new Error('Both original Ranker references are required for ' + where + '.')
      const card = universe === 'farm-life' ? references(member, candidate).next : { ...existing, schemaVersion: 1, id: member.identity, key: member.key, name: member.name }
      put(join(home, 'character.json'), { ...card, kind: 'character', franchise: candidate.source,
        ...(universe === 'farm-life' ? { characterId: candidate.outfitId ? row(candidate).characterId : null, outfitId: candidate.outfitId } : {}),
        rankerReference: { art: candidate.art, face: candidate.face, release,
          ...(originals.art && originals.face ? { sha256: { art: originals.art.sha256, face: originals.face.sha256 } } : {}) } })
      put(join(home, 'brief.md'), '# ' + candidate.name + '\n\n' + briefs[universe], true)
      put(join(home, 'active-study.json'), { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false }, true)
      put(join(home, 'v001', 'manifest.json'), { schemaVersion: 1, characterNames: { [member.key]: member.name }, fullBodyAssets: [] }, true)
      return member
    }

    const placed = new Set<string>()
    const franchiseBoards = boards.map(board => ({
      id: board.id, label: board.label,
      members: board.tiers.filter(({ tier }) => bands.has(tier)).flatMap(tier => tier.picks.map((pick): FranchiseBoardMember => {
        if (placed.has(pick.identity)) throw new Error('A character has more than one franchise Ranker placement.')
        placed.add(pick.identity)
        const source = withArt(pick)
        const { album: _album, tier: _tier, spot: _spot, franchiseReference: _reference, ...member } = installed.get(pick.identity) as FranchiseBoardMember | undefined ??
          { ...open(source, bands.get(tier.tier)!.kind === 'dlc', `${board.label} ${bands.get(tier.tier)!.label} spot ${pick.spot}`), album: 'franchise' }
        return { ...member, album: board.id === 'uma' ? 'characters' : 'franchise', tier: tier.tier, spot: pick.spot,
          franchiseReference: { art: source.art, face: source.face, release } }
      })),
      tierLabels: Object.fromEntries(board.tiers.map(tier => [tier.tier, bands.get(tier.tier)?.label ?? tier.label])),
    }))
    const history = [...installed.values()].filter(member => !placed.has(member.identity)).map((member): FranchiseBoardMember => {
      const { spot: _spot, franchiseReference: _reference, ...rest } = member
      return { ...rest, album: member.album ?? 'characters', tier: 'Unranked' }
    })
    const place = (member: AlbumMember, placement: Row) => {
      const file = contentDestination(root, join(root, member.folder, 'character.json'))
      const staged = planned.get(file)
      const current = staged ? row(JSON.parse(staged.after.toString('utf8'))) : doc(file)
      if (current.id !== member.identity) throw new Error('The canonical character record belongs to another actor.')
      put(file, { ...current, rankerPlacement: placement })
    }
    for (const board of franchiseBoards) for (const member of board.members) {
      place(member, { scope: isOfficialTier(member.tier) ? 'official' : 'dlc', board: board.id,
        band: member.tier, label: board.tierLabels[member.tier] ?? member.tier, spot: member.spot, revision })
    }
    for (const member of history) place(member, { scope: 'history' })
    const index: RankerAlbumIndex = { ...prior, franchiseRevision: revision, franchiseBoards, history }
    put(join(root, 'ranker', 'official-checklist.md'), renderRosterChecklist(universeFolders[universe], revision, franchiseBoards, true))
    put(join(root, 'ranker', 'dlc-checklist.md'), renderRosterChecklist(universeFolders[universe], revision, franchiseBoards, false))
    put(albumIndexPath(root), canonicalAlbumIndex(index))
    const slot = ({ tier, spot, identity }: FranchiseBoardMember) => `${tier}:${spot}:${identity}`
    report.push({ universe, revision, history: history.length, franchiseBoards: franchiseBoards.map(board => {
      const before = new Set((prior.franchiseBoards?.find(({ id }) => id === board.id)?.members ?? []).map(slot))
      const addedPlacements: Record<string, number[]> = {}
      for (const member of board.members) if (!before.has(slot(member))) (addedPlacements[member.tier] ??= []).push(member.spot!)
      return { board: board.label, characters: board.members.length, addedPlacements }
    }) })
  }

  if (options.check && planned.size) throw new Error('The local Ranker albums need ' + planned.size + ' updates.')
  if (!options.dryRun && !options.check) for (const [file, { before, after }] of planned) {
    mkdirSync(dirname(file), { recursive: true })
    if (!before) {
      writeFileSync(file, after, { flag: 'wx' })
      continue
    }
    const staged = file + '.' + randomUUID() + '.tmp'
    try {
      writeFileSync(staged, after, { flag: 'wx' })
      if (!readFileSync(file).equals(before)) throw new Error('An album changed while syncing. Run the command again.')
      renameSync(staged, file)
    } finally { rmSync(staged, { force: true }) }
  }
  return { revision, publishedAt, universes: report, changedFiles: planned.size }
}
