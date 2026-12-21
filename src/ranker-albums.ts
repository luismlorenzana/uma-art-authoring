import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { contentDestination, digest, jsonFile, normalSourceFile } from './private-art.js'
import { content } from '../paths.mjs'
import { roleCastFolder, universeFolders, verifiedRosterRoot } from './workspace-layout.mjs'
import { crossWorldReference, originalReferenceLibrary, originalReferences } from './original-references.js'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { keyOf } from './lib.js'
import { franchiseTierBoards } from './franchise-tiers.js'
import {
  actorAlbumFolder, albumIndexFile, albumIndexPath, canonicalAlbumIndex, isFranchiseAlbumTier, isOfficialTier, isSafeAlbumFolder, lieutenantAlbums, lieutenantRoutes, legacyRoleTiers, normalizeAlbumIndex, renderRosterChecklist,
  questCharacterFolder, rankedAlbums, safeAlbumId, type AlbumMember, type RankerAlbumIndex, type RankedAlbum, type FranchiseBoardMember,
} from './ranker-album-data.js'

type Row = Record<string, unknown>
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const rows = (raw: unknown): Row[] => Array.isArray(raw) ? raw.map(row) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''
const doc = (path: string) => existsSync(path) ? row(jsonFile(path)) : {}
const encode = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
const laneOf = { characters: 'uma', bosses: 'human', ...Object.fromEntries(lieutenantRoutes.map(route => [route, lieutenantAlbums[route].lane])) } as Record<RankedAlbum, string>

interface CanonPick {
  identity: string
  id: string
  name: string
  characterId: number | null
  outfitId: number | null
  franchise: string
  art: string
  face: string
}
interface Slot { tier: string; spot: number; picks: Partial<Record<RankedAlbum, CanonPick>> }

function pick(value: unknown): CanonPick {
  const p = row(value), identity = text(p.identity), id = text(p.id), name = text(p.name), franchise = text(p.franchise)
  if (!safeAlbumId(identity) || !safeAlbumId(id) || !name || !franchise) throw new Error('Invalid Ranker catalog pick.')
  const number = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null
  return { identity, id, name, franchise, characterId: number(p.characterId), outfitId: number(p.outfitId), art: text(p.art), face: text(p.face) }
}

/** Parse the exported role lanes independently of the franchise board placements. */
export function rankerAlbumSlots(plan: unknown) {
  const canon = row(row(plan).rankerCanon), lanes = rows(canon.lanes)
  if (canon.schemaVersion !== 1 || !Number.isSafeInteger(canon.revision) || Number(canon.revision) < 1 ||
      !Number.isFinite(Date.parse(text(canon.publishedAt)))) throw new Error('Use a finalized Ranker plan with rankerCanon schema 1.')
  const rankBands = new Map<string, { kind: 'tier' | 'dlc'; label: string }>()
  for (const band of rows(canon.rankBands)) {
    const id = text(band.id), label = text(band.label), kind = band.kind
    if (!/^T(?:[1-9]|10)$/.test(id) || !label || (kind !== 'tier' && kind !== 'dlc') || rankBands.has(id)) {
      throw new Error('Duplicate or invalid Ranker band.')
    }
    rankBands.set(id, { kind, label })
  }
  const legacyBands = canon.rankBands === undefined
  const officialTiers = legacyBands ? [...legacyRoleTiers] : [...rankBands].flatMap(([id, band]) => band.kind === 'tier' ? [id] : [])
  if (!officialTiers.length) throw new Error('The Ranker export needs official tiers.')
  officialTiers.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
  const official = new Set(officialTiers)
  const expected = [...rankedAlbums.map(album => laneOf[album]), 'enemies']
  if (lanes.length !== expected.length || expected.some(id => lanes.filter(lane => lane.id === id).length !== 1)) {
    throw new Error('Expected all six unique Ranker lanes.')
  }
  const candidates = new Map<string, CanonPick>()
  const labels = Object.fromEntries(rankedAlbums.map(album => [album,
    text(lanes.find(lane => lane.id === laneOf[album])?.label) ||
      (album === 'characters' ? 'Uma' : album === 'bosses' ? 'Human' : lieutenantAlbums[album].singular)])) as Record<RankedAlbum, string>
  const tierLabels: Record<string, string> = {}
  const byLane = new Map<string, Map<string, CanonPick>>()
  const summary = lanes.map(lane => {
    const id = text(lane.id), picked = new Map<string, CanonPick>(), seen = new Set<string>(), seenTiers = new Set<string>()
    for (const tierRow of rows(lane.tiers)) {
      const tier = text(tierRow.tier)
      if (!/^T(?:[1-9]|10)$/.test(tier) || seenTiers.has(tier)) throw new Error('Duplicate or invalid Ranker tier.')
      seenTiers.add(tier)
      if (id === 'uma' && text(tierRow.label)) tierLabels[tier] = text(tierRow.label)
      const spots = new Set<number>()
      for (const item of rows(tierRow.slots)) {
        if (typeof item.spot !== 'number' || !Number.isSafeInteger(item.spot) || item.spot < 1 || spots.has(item.spot)) {
          throw new Error('Duplicate or invalid Ranker slot.')
        }
        spots.add(item.spot)
        if (item.pick === null) continue
        if (id !== 'enemies' && official.has(tier) && item.spot > 10) throw new Error('Unexpected additional main tier slots.')
        const member = pick(item.pick)
        if (seen.has(member.id)) throw new Error('A Ranker pick appears twice in one lane.')
        seen.add(member.id)
        picked.set(tier + ':' + item.spot, member)
      }
    }
    byLane.set(id, picked)
    const main = [...picked.keys()].filter(slot => official.has(slot.split(':')[0]!)).length
    const shortlist = rows(lane.shortlist).map(pick)
    const notUsing = rows(lane.notUsing).map(pick)
    if (new Set([...seen, ...shortlist.map(p => p.id), ...notUsing.map(p => p.id)]).size !== seen.size + shortlist.length + notUsing.length) {
      throw new Error('A Ranker shortlist or exclusion duplicates another pick in the lane.')
    }
    for (const candidate of [...picked.values(), ...shortlist, ...notUsing]) {
      candidates.set(candidate.id, candidate)
      if (!candidate.outfitId) candidates.set(candidate.identity, candidate)
    }
    return { lane: id, main, otherRanked: picked.size - main, shortlist: shortlist.length, notUsing: notUsing.length }
  })
  const allies = new Set<string>(), umas = new Set<string>()
  const slots: Slot[] = []
  for (const tier of officialTiers) {
    for (let spot = 1; spot <= 10; spot++) {
      const group: Slot['picks'] = {}
      for (const album of rankedAlbums) {
        const member = byLane.get(laneOf[album])?.get(tier + ':' + spot)
        if (!member) {
          if (legacyBands) throw new Error('Each main tier needs ten aligned Uma and ally slots.')
          continue
        }
        if (album === 'characters') {
          if (member.franchise !== 'uma' || !member.characterId || !member.outfitId || umas.has(member.identity)) {
            throw new Error('The main Uma cast needs distinct identities with catalog outfits.')
          }
          umas.add(member.identity)
        } else {
          if (member.franchise === 'uma' || allies.has(member.identity)) throw new Error('Each ranked ally must be a unique non-Uma identity.')
          allies.add(member.identity)
        }
        group[album] = member
      }
      slots.push({ tier, spot, picks: group })
    }
  }
  const extraUmas = [...byLane.get('uma')!.entries()].flatMap(([key, pick]) => {
    const [tier, position] = key.split(':') as [string, string]
    return official.has(tier) ? [] : [{ tier, spot: Number(position), pick }]
  }).sort((a, b) => Number(a.tier.slice(1)) - Number(b.tier.slice(1)) || a.spot - b.spot)
  for (const { pick } of extraUmas) {
    if (!pick.outfitId || !pick.characterId || pick.franchise !== 'uma' || umas.has(pick.identity)) {
      throw new Error('Each ranked Uma outfit needs its own album identity.')
    }
    umas.add(pick.identity)
  }
  for (const [id, band] of rankBands) tierLabels[id] = band.label
  return { revision: Number(canon.revision), publishedAt: text(canon.publishedAt), slots, summary, labels, tierLabels, extraUmas,
    candidates, officialTiers, rankBands }
}

function normal(path: string) {
  if (ownerPrivatePath(path) || /(?:^|[\\/])art-private(?:[\\/]|$)/i.test(path)) throw new Error('Path is outside normal art authoring.')
  return path
}

function characterRecord(root: string, folder: string) {
  const file = normal(join(root, folder, 'character.json'))
  return existsSync(file) ? row(jsonFile(normal(normalSourceFile(root, file)))) : {}
}

function foundMembers(root: string, type: 'characters' | 'bosses' | 'lieutenants', roleFolder: string) {
  const found = new Map<string, AlbumMember>()
  const prefix = type === 'characters' ? 'characters' : roleFolder + (type === 'bosses' ? '/cast' : '/lieutenants/cast')
  const visit = (folder: string, depth: number) => {
    const path = normal(join(root, folder))
    if (!existsSync(path)) return
    if (depth === 0) {
      if (!isSafeAlbumFolder(folder, type, undefined, roleFolder)) return
      const info = characterRecord(root, folder), identity = text(info.id), name = text(info.name)
      if (!safeAlbumId(identity) || !name) return
      if (found.has(identity)) throw new Error('Two normal authoring folders hold the same identity. Resolve the duplicate before syncing.')
      found.set(identity, { identity, key: folder.split('/').at(-1)!, name, folder, tier: 'Unranked', opponent: text(row(info.uma).name) || undefined })
      return
    }
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (entry.isDirectory() && safeAlbumId(entry.name) && !ownerPrivatePath(entry.name) && entry.name !== 'art-private') visit(folder + '/' + entry.name, depth - 1)
    }
  }
  visit(prefix, type === 'characters' ? 1 : 3)
  return found
}

type Universe = 'farm-life' | 'cyberpunk' | 'high-fantasy'
const universes: readonly Universe[] = ['farm-life', 'cyberpunk', 'high-fantasy']
export const isRankerUniverse = (value: string): value is Universe => universes.some(universe => universe === value)
const species = { characters: 'uma', bosses: 'human', elves: 'elf', tieflings: 'devil', aasimar: 'angel' } as const

export function installedRankerIndex(root: string): RankerAlbumIndex | undefined {
  const index = normalizeAlbumIndex(doc(albumIndexPath(root)))
  if (index.kind === 'ranker-albums' && index.schemaVersion === 1) return index as unknown as RankerAlbumIndex
}

interface Options {
  work: string
  plan: unknown
  master: string[]
  ranker: string
  universe?: Universe
  referencesOnly?: boolean
  boardsOnly?: boolean
  dryRun?: boolean
  check?: boolean
}

export function prepareRankerAlbums(options: Options) {
  const { revision, publishedAt, slots, summary, labels, tierLabels, extraUmas, candidates, officialTiers, rankBands } = rankerAlbumSlots(options.plan)
  const work = realpathSync(options.work)
  const library = originalReferenceLibrary(normal(options.ranker), options.master.map(normal))
  const operatorArt = new Map(rows(doc(normal(join(options.ranker, 'imports', 'arknights.json'))).units)
    .filter(unit => /^ak-endfield-[a-z0-9-]+$/.test(text(unit.id)))
    .map(unit => [text(unit.id), text(row(unit.images).splash)]))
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
    const roleFolder = roleCastFolder(universe, root)
    const prior = installedRankerIndex(root)
    const stableActors = prior?.actorLayout === 'stable-id'
    const boardsOnly = options.boardsOnly || (stableActors && !options.referencesOnly)
    const cleanQuest = universe === 'high-fantasy' && (!prior || prior.questLayout === 'franchise-cast' || stableActors)
    if (!options.referencesOnly && prior && prior.revision > revision) {
      throw new Error('The supplied Ranker revision predates the installed album revision.')
    }
    if ((options.referencesOnly || boardsOnly) && !prior) throw new Error('Install the Ranker album index before refreshing it.')
    if (boardsOnly && (prior?.franchiseRevision ?? 0) > revision) throw new Error('The supplied plan predates the installed franchise boards.')
    const installedMembers = (type: 'characters' | 'bosses' | 'lieutenants') => cleanQuest || stableActors
      ? new Map((prior?.albums[type] ?? []).map(member => [member.identity, member])) : foundMembers(root, type, roleFolder)
    const existing = boardsOnly ? { characters: new Map<string, AlbumMember>(), bosses: new Map<string, AlbumMember>(), lieutenants: new Map<string, AlbumMember>() }
      : { characters: installedMembers('characters'), bosses: installedMembers('bosses'), lieutenants: installedMembers('lieutenants') }
    const byType = (type: RankedAlbum) => existing[type === 'characters' || type === 'bosses' ? type : 'lieutenants']
    const occupied = new Set<string>()
    const folders = new Map<string, string>()
    const roles = []
    const index: RankerAlbumIndex = boardsOnly ? { ...prior!, franchiseRevision: revision } : options.referencesOnly ? { ...prior!, albums: {} } :
      { schemaVersion: 1, kind: 'ranker-albums', revision, publishedAt, labels, tierLabels, albums: {} }
    if (stableActors) index.actorLayout = 'stable-id'
    else if (cleanQuest) index.questLayout = 'franchise-cast'
    const albums = options.referencesOnly ? prior!.albums : undefined
    const partySlots = new Map(slots.map(slot => [slot.tier + ':' + slot.spot, slot]))
    const mainUmaRoster: Row[] = []
    const questBrief = 'Use docs/workflows/uma-quest.md. Pin the wearer’s original references and approved Farm Spring base.\n'

    function refresh(member: AlbumMember, type: RankedAlbum | 'franchise', rankedPick?: CanonPick, anchor?: CanonPick) {
      if (!isSafeAlbumFolder(member.folder, type, universe === 'high-fantasy' ? member.identity : undefined, roleFolder) ||
          !safeAlbumId(member.identity)) throw new Error('Invalid normal album entry.')
      const folder = contentDestination(root, join(root, member.folder))
      const previousOwner = folders.get(folder.toLowerCase())
      if (previousOwner && previousOwner !== member.identity) throw new Error('Two cast members would share one album folder.')
      folders.set(folder.toLowerCase(), member.identity)
      const recordFile = join(folder, 'character.json'), record = characterRecord(root, member.folder)
      if (record.id && record.id !== member.identity) throw new Error('A cast folder already belongs to another identity.')
      occupied.add(member.identity)
      const { identity, name, key, tier, spot } = member
      const existingOutfit = typeof record.outfitId === 'number' ? record.outfitId : null
      const exact = rankedPick ?? (type === 'characters'
        ? candidates.get(String(existingOutfit)) : candidates.get(identity))
      const source = exact ?? (existingOutfit ? { id: String(existingOutfit), outfitId: existingOutfit, art: '', face: '' } : undefined)
      const refs = originalReferences({ root, folder, current: record.references, pick: source, library, putImage,
        refreshBody: !!rankedPick && type === 'characters' && !!existingOutfit && existingOutfit !== rankedPick.outfitId })
      const next: Row = { ...record, schemaVersion: 1, id: identity, name, key, references: refs.references }
      if (crossWorldReference(row(next.authoringBase)) && universe !== 'cyberpunk') delete next.authoringBase
      if (rankedPick && type !== 'franchise' && typeof spot === 'number') {
        const order = (Number(tier.slice(1)) - 1) * 10 + spot
        const uma = anchor && { id: anchor.identity, name: anchor.name, tier, order }
        Object.assign(next, { rankerTier: tier, castRevision: revision, ...(cleanQuest || !uma ? {} : { uma }),
          ...(type === 'characters' ? { characterId: rankedPick.characterId, outfitId: rankedPick.outfitId } :
            cleanQuest ? { game: universe, franchise: rankedPick.franchise } :
              { game: universe, app: type === 'bosses' ? 'bosses' : 'lieutenants', species: species[type], franchise: rankedPick.franchise,
                role: type === 'bosses' ? 'boss' : 'lieutenant' }) })
        if (type === 'characters' && officialTiers.includes(tier)) mainUmaRoster.push({
          id: identity, name, characterId: rankedPick.characterId, outfitId: rankedPick.outfitId,
          tier, order, record: '../' + member.folder + '/character.json',
        })
      } else if (!options.referencesOnly && tier === 'Unranked') {
        next.rankerTier = tier
        next.castRevision = revision
      }
      next.kind ??= cleanQuest ? 'quest-character' : type === 'franchise' ? 'franchise-cast-character'
        : type === 'characters' ? 'playable-cast-character' : 'enemy-cast-character'
      if (type === 'franchise' && rankedPick) Object.assign(next, {
        game: universe, franchise: rankedPick.franchise, characterId: rankedPick.characterId, outfitId: rankedPick.outfitId,
        rankerTier: tier, castRevision: revision,
      })
      if (universe !== 'cyberpunk' || !record.id) put(recordFile, next)
      if (universe === 'farm-life') put(join(folder, 'farm-authoring-inputs.json'), {
        schemaVersion: 1, kind: 'farm-authoring-inputs', actorId: identity, role: type === 'franchise' ? 'franchise' : species[type],
        references: [refs.body && { ...refs.body, kind: 'original-art' }, refs.face && { ...refs.face, kind: 'original-profile' }].filter(Boolean),
      })
      const brief = '# ' + name + '\n\n' + (universe === 'high-fantasy'
        ? questBrief
        : 'Use the original full-body reference and profile portrait in character.json. Save new studies in versioned folders and use this universe’s selected base for later passes.\n')
      const briefFile = join(folder, 'brief.md')
      if (!existsSync(briefFile)) put(briefFile, brief, true)
      else if (universe !== 'cyberpunk') {
        const existingBrief = readFileSync(normalSourceFile(root, briefFile), 'utf8')
        const updated = existingBrief.replace(/^.*approved Cyberpunk pilot suit and the original full-body reference.*$/m,
          'Use the original full-body reference and profile portrait in character.json for identity. Save studies in versioned folders for owner review.')
        if (updated !== existingBrief) put(briefFile, updated)
      }
      if (universe === 'high-fantasy' && !record.id) {
        put(join(folder, 'active-study.json'), { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false }, true)
        put(join(folder, 'v001', 'manifest.json'), { schemaVersion: 1, characterNames: { [key]: name }, fullBodyAssets: [] }, true)
      }
      const { rankerReference: previousReference, ...entry } = member
      return { entry: { ...entry, ...(refs.body ? { rankerReference: refs.body.file } :
        universe === 'cyberpunk' && previousReference ? { rankerReference: previousReference } : {}) },
      hasBody: !!refs.body, hasFace: !!refs.face, newActor: !record.id }
    }

    for (const type of boardsOnly ? [] : rankedAlbums) {
      const existingType = byType(type)
      const active: AlbumMember[] = []
      const stats = { album: type, ranked: 0, unranked: 0, originalBodies: 0, profiles: 0, newActors: 0, missingBodies: 0, missingProfiles: 0 }
      const remember = (result: ReturnType<typeof refresh>) => {
        active.push(result.entry)
        stats[result.entry.tier === 'Unranked' ? 'unranked' : 'ranked']++
        if (result.hasBody) stats.originalBodies++
        else stats.missingBodies++
        if (result.hasFace) stats.profiles++
        else stats.missingProfiles++
        if (result.newActor) stats.newActors++
      }
      if (albums) {
        for (const entry of albums[type] ?? []) remember(refresh(entry, type))
      } else {
        const picks = slots.flatMap(({ tier, spot, picks }) => {
          const pick = picks[type]
          return pick ? [{ tier, spot, pick, anchor: picks.characters }] : []
        })
        if (universe !== 'cyberpunk' && type === 'characters') picks.push(...extraUmas.map(slot => ({ ...slot, anchor: slot.pick })))
        for (const { tier, spot, pick, anchor } of picks) {
          const old = existingType.get(pick.identity)
          const baseKey = keyOf(pick.name) || pick.identity
          const taken = type === 'characters' && [...existingType.values()].some(entry => entry.key === baseKey)
          const key = old?.key ?? (taken ? baseKey + '-' + pick.id : baseKey)
          const order = (Number(tier.slice(1)) - 1) * 10 + spot
          const castFolder = 'tier-' + tier.slice(1) + '/' + String(order).padStart(2, '0') +
            (anchor ? '-' + (keyOf(anchor.name) || anchor.identity) : '')
          const folder = stableActors ? actorAlbumFolder(pick.identity) : cleanQuest ? questCharacterFolder(pick.identity) : old?.folder ?? (type === 'characters' ? 'characters/' + key :
            roleFolder + '/' + (type === 'bosses' ? '' : 'lieutenants/') + 'cast/' + castFolder + '/' + key)
          const label = (role: RankedAlbum) => universe === 'cyberpunk'
            ? role === 'bosses' ? 'Human' : role === 'characters' ? 'Uma' : lieutenantAlbums[role].singular
            : labels[role]!
          const group = partySlots.get(tier + ':' + spot)?.picks
          const links = group && rankedAlbums.flatMap(other => {
            const actor = group[other]
            if (!actor || other === type) return []
            const actorFolder = byType(other).get(actor.identity)
            return [{ type: other, id: other === 'characters' ? actorFolder?.key ?? (keyOf(actor.name) || actor.identity) : actor.identity,
              name: actor.name, label: label(other) }]
          })
          remember(refresh({ identity: pick.identity, key, name: pick.name, folder, tier, spot,
            ...(type !== 'characters' && anchor ? { opponent: anchor.name } : {}), ...(links ? { links } : {}) }, type, pick, anchor))
        }
        const retired = type === 'characters' || type === 'bosses' ? existingType.values() : (prior?.albums[type] ?? [])
        for (const entry of retired) {
          if (occupied.has(entry.identity)) continue
          // A former lieutenant may have moved to a different active lane.
          if (type !== 'characters' && type !== 'bosses' && slots.some(slot => lieutenantRoutes.some(role => slot.picks[role]?.identity === entry.identity))) continue
          const { spot: _spot, links: _links, ...unranked } = entry
          remember(refresh({ ...unranked, ...(stableActors ? { folder: actorAlbumFolder(entry.identity) } : cleanQuest ? { folder: questCharacterFolder(entry.identity) } : {}), tier: 'Unranked' }, type))
        }
      }
      index.albums[type] = active
      roles.push(stats)
    }
    const split = lieutenantRoutes.flatMap(type => index.albums[type] ?? [])
    const splitIds = new Set(split.map(member => member.identity))
    const priorGeneric = options.referencesOnly || boardsOnly ? prior!.albums.lieutenants ?? [] : [...existing.lieutenants.values()]
    const remainder = priorGeneric.filter(member => !splitIds.has(member.identity)).map(member => boardsOnly ? member : refresh(member, 'elves').entry)
    if (!boardsOnly) index.albums.lieutenants = [...split, ...remainder]
    if (universe === 'farm-life' && !options.referencesOnly && !boardsOnly) {
      const rosterFile = join(root, 'cast', 'roster.json'), old = doc(rosterFile)
      put(rosterFile, { ...old, kind: 'playable-roster', rankerBoard: 'uma', rankerRevision: revision,
        rankerUpdatedAt: publishedAt, rankerPlanGeneratedAt: row(options.plan).generatedAt, tiers: officialTiers, characters: mainUmaRoster })
      put(join(root, 'enemies', 'cast', albumIndexFile), { ...index, albums: { bosses: index.albums.bosses } })
    }
    if (!options.referencesOnly) {
      const { boards, release } = franchiseTierBoards(options.plan)
      if ((boardsOnly || universe === 'high-fantasy') && boards.length !== 5) throw new Error('Use a published Ranker plan with all five franchise boards.')
      const installed = new Map<string, FranchiseBoardMember>()
      for (const role of rankedAlbums) for (const member of index.albums[role] ?? []) {
        installed.set(member.identity, { ...member, album: role })
      }
      for (const member of remainder) {
        if (!installed.has(member.identity)) installed.set(member.identity, { ...member, album: universe === 'high-fantasy' ? 'lieutenants' : 'elves' })
      }
      for (const board of prior?.franchiseBoards ?? []) for (const member of board.members) {
        if (member.album === 'franchise' && isSafeAlbumFolder(member.folder, 'franchise') && !installed.has(member.identity)) installed.set(member.identity, member)
      }
      const knownBoards = new Set<string>()
      const added = new Map<string, FranchiseBoardMember>()
      const franchiseBoards = boards.map(board => {
        if (knownBoards.has(board.id)) throw new Error('Duplicate franchise Ranker board.')
        knownBoards.add(board.id)
        const identities = new Set<string>()
        const tiers = board.tiers.filter(({ tier }) => rankBands.size ? rankBands.has(tier) : isFranchiseAlbumTier(tier))
        const members = tiers.flatMap(tier => tier.picks.map(candidate => {
          if (identities.has(candidate.identity)) throw new Error('Duplicate franchise Ranker board placement.')
          identities.add(candidate.identity)
          const order = { tier: tier.tier, spot: candidate.spot }
          const old = installed.get(candidate.identity) ?? added.get(candidate.identity)
          const source = { ...candidate, art: operatorArt.get(candidate.id) || candidate.art, franchise: candidate.source }
          const franchiseReference = { art: source.art, face: source.face, release }
          const band = rankBands.get(tier.tier)
          if ((!rankBands.size && tier.tier === 'T6') || (boardsOnly && !old && band?.kind === 'dlc')) {
            const body = library('art', source), face = library('face', source)
            if (!body || !face) {
              throw new Error(`Both original Ranker references are required for ${board.label} ${band?.label ?? tier.label} spot ${candidate.spot}.`)
            }
            const home = old?.folder ?? (stableActors ? actorAlbumFolder(candidate.identity) : questCharacterFolder(candidate.identity))
            const actor = old ?? { identity: candidate.identity, key: candidate.identity, name: candidate.name,
              folder: home, album: 'franchise' as const, ...order }
            const existing = characterRecord(root, home)
            if (existing.id && existing.id !== actor.identity) throw new Error('A franchise album belongs to another identity.')
            const recordPath = join(root, home, 'character.json')
            if (universe === 'farm-life' && actor.album === 'franchise') {
              refresh({ ...actor, ...order }, 'franchise', source)
            } else {
              put(recordPath, { ...existing, schemaVersion: 1,
                kind: existing.kind ?? (cleanQuest ? 'quest-character' : 'franchise-cast-character'),
                id: actor.identity, key: actor.key, name: actor.name, franchise: candidate.source,
                ...(actor.album === 'franchise' ? { rankerTier: tier.tier, castRevision: revision } : {}),
                rankerReference: { ...franchiseReference, sha256: { art: body.sha256, face: face.sha256 } } })
              put(join(root, home, 'brief.md'), '# ' + candidate.name + '\n\n' + (cleanQuest ? questBrief
                : 'Use the shared Ranker originals in Base Art. Author the Farm Spring base first and use its approval as a reference for this album.\n'), true)
            }
            put(join(root, home, 'active-study.json'), { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false }, true)
            put(join(root, home, 'v001', 'manifest.json'), { schemaVersion: 1, characterNames: { [actor.key]: actor.name }, fullBodyAssets: [] }, true)
            if (!old) added.set(actor.identity, actor)
            return { ...actor, ...order, franchiseReference }
          }
          if (old) return { ...old, ...order, franchiseReference }
          if (boardsOnly) {
            const folder = stableActors ? actorAlbumFolder(candidate.identity) : questCharacterFolder(candidate.identity)
            const home = join(root, folder)
            const owner = characterRecord(root, folder)
            if (owner.id && owner.id !== candidate.identity) throw new Error('A franchise album belongs to another identity.')
            put(join(home, 'character.json'), { schemaVersion: 1, kind: cleanQuest ? 'quest-character' : 'franchise-cast-character', id: candidate.identity,
              key: candidate.identity, name: candidate.name, franchise: candidate.source, rankerReference: franchiseReference }, true)
            put(join(home, 'brief.md'), '# ' + candidate.name + '\n\n' + (universe === 'high-fantasy' ? questBrief
              : 'Use the shared Ranker references in Base Art. Save authored versions in this album.\n'), true)
            const actor = { identity: candidate.identity, key: candidate.identity, name: candidate.name, folder, album: 'franchise' as const,
              ...order, franchiseReference }
            added.set(actor.identity, actor)
            return actor
          }
          const seed = refresh({ identity: candidate.identity, key: candidate.identity, name: candidate.name,
            folder: stableActors ? actorAlbumFolder(candidate.identity) : questCharacterFolder(candidate.identity), ...order }, 'franchise', { ...candidate, franchise: candidate.source })
          if (!seed.hasBody || !seed.hasFace) throw new Error('A new franchise Ranker entry needs both original references.')
          const actor = { ...seed.entry, album: 'franchise' as const, franchiseReference }
          added.set(actor.identity, actor)
          const home = join(root, actor.folder)
          put(join(home, 'active-study.json'), { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false }, true)
          put(join(home, 'v001', 'manifest.json'), { schemaVersion: 1, characterNames: { [actor.key]: actor.name }, fullBodyAssets: [] }, true)
          return actor
        }))
        return { id: board.id, label: board.label, members,
          tierLabels: Object.fromEntries(board.tiers.map(tier => [tier.tier, rankBands.get(tier.tier)?.label ?? tier.label])),
        }
      })
      if (franchiseBoards.length) {
        index.franchiseBoards = franchiseBoards
        index.franchiseRevision = revision
      }
    }
    if (universe === 'high-fantasy' && options.referencesOnly && index.franchiseBoards) {
      const picks = new Map(franchiseTierBoards(options.plan).boards.flatMap(board => board.tiers.flatMap(tier =>
        tier.picks.map(candidate => [candidate.identity, { ...candidate, franchise: candidate.source }] as const))))
      index.franchiseBoards = index.franchiseBoards.map(board => ({ ...board, members: board.members.map(member => {
        if (member.album !== 'franchise') return member
        const pick = picks.get(member.identity)
        const reference = refresh(member, 'franchise', pick && { ...pick, art: operatorArt.get(pick.id) || pick.art }).entry
        return { ...reference, album: member.album }
      }) }))
    }
    if (stableActors && !options.referencesOnly) {
      const boards = index.franchiseBoards ?? []
      const active = new Set(boards.flatMap(board => board.members.map(member => member.identity)))
      const place = (member: AlbumMember, placement: Row) => {
        const file = contentDestination(root, join(root, member.folder, 'character.json'))
        const staged = planned.get(file)
        const current = staged ? row(JSON.parse(staged.after.toString('utf8'))) : doc(file)
        if (current.id !== member.identity) throw new Error('The canonical character record belongs to another actor.')
        put(file, { ...current, rankerPlacement: placement })
      }
      for (const board of boards) for (const member of board.members) {
        const band = rankBands.get(member.tier)
        place(member, { scope: isOfficialTier(member.tier) ? 'official' : 'dlc', board: board.id,
          band: member.tier, label: band?.label ?? board.tierLabels?.[member.tier] ?? member.tier, spot: member.spot, revision })
      }
      for (const board of prior?.franchiseBoards ?? []) for (const member of board.members) {
        if (!active.has(member.identity)) place(member, { scope: 'history' })
      }
      put(join(root, 'ranker', 'official-checklist.md'), renderRosterChecklist(universeFolders[universe], revision, boards, true))
      put(join(root, 'ranker', 'dlc-checklist.md'), renderRosterChecklist(universeFolders[universe], revision, boards, false))
    } else if ((universe === 'farm-life' || boardsOnly) && !options.referencesOnly) {
      const world = universeFolders[universe]
      const queues = index.franchiseBoards ?? rankedAlbums.map(role => ({
        id: species[role], label: labels[role], members: index.albums[role]!.filter(member => member.tier !== 'Unranked'),
      }))
      const listing = queues.map(board => '## ' + board.label + '\n\n' + board.members.map(member =>
        '- [ ] ' + (('tierLabels' in board ? board.tierLabels?.[member.tier] : undefined) ?? tierLabels[member.tier] ?? member.tier) + ' · ' + member.spot + ' · ' + member.name +
        ' ([album](http://127.0.0.1:4323/character-art/' + world + '/' + board.id + '/' + member.identity + '))').join('\n'))
      put(join(root, 'cast', 'authoring-checklist.md'), '# ' + world + ' Ranker authoring queue\n\nRanker revision ' + revision +
        ' · ' + publishedAt + '\n\nCheck exact completion in each album.\n\n' +
        (cleanQuest ? 'Follow the current Quest workflow in docs/workflows/uma-quest.md.\n\n' : '') +
        listing.join('\n\n') + '\n')
    }
    put(albumIndexPath(root), stableActors ? canonicalAlbumIndex(index) : index)
    const franchiseBoards = index.franchiseBoards?.map(board => {
      const counts = { board: board.label, casts: board.members.length, referenceAlbums: board.members.filter(member => member.album === 'franchise').length }
      if (!boardsOnly) return counts
      const previous = prior?.franchiseBoards?.find(({ id }) => id === board.id)?.members ?? []
      const placementKey = ({ tier, spot, identity }: FranchiseBoardMember) => `${tier}:${spot}:${identity}`
      const installed = new Set(previous.map(placementKey))
      const addedPlacements: Record<string, number[]> = {}
      for (const member of board.members) {
        if (member.spot !== undefined && !installed.has(placementKey(member))) (addedPlacements[member.tier] ??= []).push(member.spot)
      }
      return { ...counts, addedPlacements }
    })
    report.push({ universe, revision: index.franchiseRevision ?? index.revision, roles, otherLieutenants: remainder.length, franchiseBoards })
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
  return { revision, publishedAt, lanes: summary, universes: report, changedFiles: planned.size }
}
