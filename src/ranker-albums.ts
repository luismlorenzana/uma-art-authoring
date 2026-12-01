import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { contentDestination, digest, jsonFile, normalSourceFile } from './private-art.js'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { keyOf } from './lib.js'
import {
  albumIndexFile, isMainAlbumTier, isSafeAlbumFolder, lieutenantAlbums, lieutenantRoutes, mainTiers,
  rankedAlbums, safeAlbumId, type AlbumMember, type RankerAlbumIndex, type RankedAlbum,
} from './ranker-album-data.js'

type Row = Record<string, unknown>
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const rows = (raw: unknown): Row[] => Array.isArray(raw) ? raw.map(row) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''
const doc = (path: string) => existsSync(path) ? row(jsonFile(path)) : {}
const slashed = (path: string) => path.split(sep).join('/')
const imageExt = /^\.(?:webp|png|jpe?g|avif)$/i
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
interface Slot { tier: string; spot: number; picks: Record<RankedAlbum, CanonPick> }

function pick(value: unknown): CanonPick {
  const p = row(value), identity = text(p.identity), id = text(p.id), name = text(p.name), franchise = text(p.franchise)
  if (!safeAlbumId(identity) || !safeAlbumId(id) || !name || !franchise) throw new Error('Invalid Ranker catalog pick.')
  const number = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null
  return { identity, id, name, franchise, characterId: number(p.characterId), outfitId: number(p.outfitId), art: text(p.art), face: text(p.face) }
}

/** The main art cast is the five aligned T1–T5 grids. Also validate and count the other exported rankings. */
export function rankerAlbumSlots(plan: unknown) {
  const canon = row(row(plan).rankerCanon), lanes = rows(canon.lanes)
  if (canon.schemaVersion !== 1 || !Number.isSafeInteger(canon.revision) || Number(canon.revision) < 1 ||
      !Number.isFinite(Date.parse(text(canon.publishedAt)))) throw new Error('Use a finalized Ranker plan with rankerCanon schema 1.')
  const expected = [...rankedAlbums.map(album => laneOf[album]), 'enemies']
  if (lanes.length !== expected.length || expected.some(id => lanes.filter(lane => lane.id === id).length !== 1)) {
    throw new Error('Expected all six unique Ranker lanes.')
  }
  const byLane = new Map<string, Map<string, CanonPick>>()
  const summary = lanes.map(lane => {
    const id = text(lane.id), picked = new Map<string, CanonPick>(), seen = new Set<string>(), seenTiers = new Set<string>()
    for (const tierRow of rows(lane.tiers)) {
      const tier = text(tierRow.tier)
      if (!/^T(?:[1-9]|10)$/.test(tier) || seenTiers.has(tier)) throw new Error('Duplicate or invalid Ranker tier.')
      seenTiers.add(tier)
      const spots = new Set<number>()
      for (const item of rows(tierRow.slots)) {
        if (typeof item.spot !== 'number' || !Number.isSafeInteger(item.spot) || item.spot < 1 || spots.has(item.spot)) {
          throw new Error('Duplicate or invalid Ranker slot.')
        }
        spots.add(item.spot)
        if (item.pick === null) continue
        const member = pick(item.pick)
        if (seen.has(member.id)) throw new Error('A Ranker pick appears twice in one lane.')
        seen.add(member.id)
        picked.set(tier + ':' + item.spot, member)
      }
    }
    byLane.set(id, picked)
    const main = [...picked.keys()].filter(slot => isMainAlbumTier(slot.split(':')[0]!)).length
    const shortlist = rows(lane.shortlist).map(pick)
    const notUsing = rows(lane.notUsing).map(pick)
    if (new Set([...seen, ...shortlist.map(p => p.id), ...notUsing.map(p => p.id)]).size !== seen.size + shortlist.length + notUsing.length) {
      throw new Error('A Ranker shortlist or exclusion duplicates another pick in the lane.')
    }
    return { lane: id, main, otherRanked: picked.size - main, shortlist: shortlist.length, notUsing: notUsing.length }
  })
  const allies = new Set<string>(), umas = new Set<string>()
  const slots: Slot[] = []
  for (const tier of mainTiers) {
    for (let spot = 1; spot <= 10; spot++) {
      const group = {} as Record<RankedAlbum, CanonPick>
      for (const album of rankedAlbums) {
        const member = byLane.get(laneOf[album])?.get(tier + ':' + spot)
        if (!member) throw new Error('Each main tier needs ten aligned Uma and ally slots.')
        if (album === 'characters') {
          if (member.franchise !== 'uma' || !member.characterId || !member.outfitId || umas.has(member.identity)) {
            throw new Error('The main Uma cast needs 50 distinct identities with catalog outfits.')
          }
          umas.add(member.identity)
        } else {
          if (member.franchise === 'uma' || allies.has(member.identity)) throw new Error('Each of the 200 allies must be unique.')
          allies.add(member.identity)
        }
        group[album] = member
      }
      slots.push({ tier, spot, picks: group })
    }
  }
  if (summary.some(lane => lane.lane !== 'enemies' && lane.main !== slots.length)) throw new Error('Unexpected additional main tier slots.')
  return { revision: Number(canon.revision), publishedAt: text(canon.publishedAt), slots, summary }
}

function normal(path: string) {
  if (ownerPrivatePath(path) || /(?:^|[\\/])art-private(?:[\\/]|$)/i.test(path)) throw new Error('Path is outside normal art authoring.')
  return path
}

function characterRecord(root: string, folder: string) {
  const file = normal(join(root, folder, 'character.json'))
  return existsSync(file) ? row(jsonFile(normal(normalSourceFile(root, file)))) : {}
}

function foundMembers(root: string, type: 'characters' | 'bosses' | 'lieutenants') {
  const found = new Map<string, AlbumMember>()
  const prefix = type === 'characters' ? 'characters' : type === 'bosses' ? 'enemies/cast' : 'enemies/lieutenants/cast'
  const visit = (folder: string, depth: number) => {
    const path = normal(join(root, folder))
    if (!existsSync(path)) return
    if (depth === 0) {
      if (!isSafeAlbumFolder(folder, type)) return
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

function sourceImage(roots: string[], candidates: string[]) {
  for (const path of candidates) {
    if (!path || !imageExt.test(extname(path)) || !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(path) ||
        path.split('/').some(segment => !segment || segment.startsWith('.'))) continue
    normal(path)
    for (const root of roots) {
      if (existsSync(join(root, path))) return normal(normalSourceFile(root, path))
    }
  }
}

export function prepareRankerAlbums(options: { work: string; plan: unknown; master: string[]; ranker: string; dryRun?: boolean; check?: boolean }) {
  const { revision, publishedAt, slots, summary } = rankerAlbumSlots(options.plan)
  const work = realpathSync(options.work), master = options.master.map(path => realpathSync(normal(path)))
  const ranker = realpathSync(normal(options.ranker))
  const masters = master.map(path => {
    const release = doc(join(path, 'manifest.json'))
    const index = typeof release.art === 'string'
      ? doc(normal(normalSourceFile(path, normal(release.art))))
      : row(release.art)
    return {
      path, art: row(index.images),
      hashes: new Map(rows(release.files).map(file => [text(file.path), text(file.sha256)])),
    }
  })
  const cyberRoot = join(work, 'cyberpunk')
  const approved = Object.fromEntries((['characters', 'bosses', 'lieutenants'] as const).map(type => {
    const dir = join(cyberRoot, ...(type === 'characters' ? [] : type === 'bosses' ? ['enemies'] : ['enemies', 'lieutenants']), 'approved')
    return [type, { dir, assets: rows(doc(join(dir, 'manifest.json')).assets) }]
  })) as Record<'characters' | 'bosses' | 'lieutenants', { dir: string; assets: Row[] }>
  const newFiles = new Map<string, Buffer>(), indices = new Map<string, string>()
  const report = []
  const writeNew = (file: string, value: unknown) => {
    file = contentDestination(work, normal(file))
    if (!existsSync(file)) newFiles.set(file, Buffer.isBuffer(value) ? value : Buffer.from(typeof value === 'string' ? value : encode(value)))
  }
  const usedFolders = new Set<string>()
  const missing: string[] = []
  const copied = new Set<string>()
  const assetCache = new Map<string, Buffer>()
  const bytesFor = (file: string) => {
    const before = assetCache.get(file)
    if (before) return before
    const bytes = readFileSync(file)
    assetCache.set(file, bytes)
    return bytes
  }

  for (const universe of ['farm-life', 'cyberpunk', 'high-fantasy'] as const) {
    const root = realpathSync(join(work, universe))
    const existing = {
      characters: foundMembers(root, 'characters'),
      bosses: universe === 'farm-life' ? new Map<string, AlbumMember>() : foundMembers(root, 'bosses'),
      lieutenants: universe === 'farm-life' ? new Map<string, AlbumMember>() : foundMembers(root, 'lieutenants'),
    }
    const index: RankerAlbumIndex = { schemaVersion: 1, kind: 'ranker-albums', revision, publishedAt, albums: {} }
    const indexPath = contentDestination(work, join(root, 'cast', albumIndexFile))
    const previous = doc(indexPath)
    if (previous.kind === 'ranker-albums' && Number(previous.revision) > revision) {
      throw new Error('The supplied Ranker revision predates the installed album revision.')
    }
    // prepareFarmSections owns the Farm lieutenant lists. A Ranker refresh updates the Uma lane.
    if (universe === 'farm-life' && previous.kind === 'ranker-albums' && previous.schemaVersion === 1) {
      const prior = row(previous.albums)
      for (const type of lieutenantRoutes) {
        const members = prior[type]
        if (Array.isArray(members)) index.albums[type] = members as AlbumMember[]
      }
    }
    const definitions = rankedAlbums.filter(type => universe !== 'farm-life' || type === 'characters')
    for (const type of definitions) index.albums[type] = []
    const newActors: Record<string, number> = Object.fromEntries(definitions.map(type => [type, 0]))
    const referencesAdded: Record<string, number> = Object.fromEntries(definitions.map(type => [type, 0]))
    const picked = new Set<string>()
    for (const slot of slots) {
      const party = definitions.map(type => {
        const member = slot.picks[type], anchor = slot.picks.characters
        const role = type === 'characters' || type === 'bosses' ? type : 'lieutenants'
        const old = existing[role].get(member.identity)
        const key = old?.key ?? (keyOf(member.name) || member.identity)
        const order = (Number(slot.tier.slice(1)) - 1) * 10 + slot.spot
        const rankPath = 'tier-' + slot.tier.slice(1) + '/' + String(order).padStart(2, '0') + '-' + (keyOf(anchor.name) || anchor.identity) + '/'
        const folder = old?.folder ?? (role === 'characters' ? 'characters/' + key : 'enemies/' +
          (role === 'lieutenants' ? 'lieutenants/' : '') + 'cast/' + rankPath + key)
        if (!isSafeAlbumFolder(folder, type)) throw new Error('Invalid album folder.')
        const actorPath = contentDestination(work, join(root, folder))
        const canonicalKey = actorPath.toLowerCase()
        const partialSeed = !old && existsSync(actorPath) && readdirSync(actorPath, { withFileTypes: true }).every(entry =>
          entry.name === 'references' && entry.isDirectory() &&
          readdirSync(join(actorPath, entry.name), { withFileTypes: true }).every(file =>
            file.isFile() && /^ranker-[a-z0-9-]+-[a-f0-9]{12}\.(?:webp|png|jpe?g|avif)$/.test(file.name)))
        if (usedFolders.has(canonicalKey) || (!old && existsSync(actorPath) && !partialSeed)) {
          throw new Error('A new cast folder would conflict with an existing character folder.')
        }
        usedFolders.add(canonicalKey)
        const record = old ? characterRecord(root, folder) : {}
        const entry: AlbumMember = {
          identity: member.identity, key, name: member.name, folder, tier: slot.tier, spot: slot.spot,
          ...(role === 'characters' ? {} : { opponent: anchor.name }),
        }
        picked.add(member.identity)
        const references = rows(record.references)
        const currentArt = references.find(ref => ref.kind === 'art')
        const changedOutfit = role === 'characters' && typeof record.outfitId === 'number' && record.outfitId !== member.outfitId
        const existingRef = currentArt && normal(text(currentArt.file))
        const reusable = existingRef && existsSync(resolve(actorPath, existingRef)) &&
          normal(normalSourceFile(work, resolve(actorPath, normal(existingRef))))
        const starter = (ref: Row) => ref.source === 'ranker' || ref.source === 'cyberpunk-approved'
        const fallback = universe === 'high-fantasy' ? references.find(ref => ref.kind === 'legacy-art' && starter(ref)) : undefined
        if (reusable && existingRef && currentArt && starter(currentArt)) entry.rankerReference = existingRef
        else if (fallback && typeof fallback.file === 'string') entry.rankerReference = normal(fallback.file)
        if ((!reusable || changedOutfit) && !(universe === 'high-fantasy' && reusable)) {
          const lead = approved[role]
          const match = universe === 'high-fantasy' ? lead.assets.find(a =>
            row(a.approval).status === 'approved' && row(a.approval).by === 'owner' && (
              role === 'characters' ? a.outfit === 'pilot' && keyOf(text(a.character)) === keyOf(member.name)
                : a.look === 'combat-station' && a.unitId === member.identity
            )) : undefined
          const fromApproved = match && normal(normalSourceFile(cyberRoot, resolve(lead.dir, normal(text(match.image)))))
          let fromMaster: string | undefined
          if (role === 'characters' && !fromApproved) {
            for (const master of masters) {
              const render = text(row(row(master.art['outfit-renders'])[String(member.outfitId)]).path)
              const candidate = sourceImage([master.path], [render, member.art, member.face])
              if (!candidate) continue
              const expected = master.hashes.get(slashed(relative(master.path, candidate)))
              if (expected && digest(bytesFor(candidate)) !== expected) throw new Error('A master reference changed.')
              fromMaster = candidate
              break
            }
          } else if (role !== 'characters' && !fromApproved) {
            fromMaster = sourceImage([ranker], [member.art, member.face])
          }
          const from = fromApproved || fromMaster
          if (!from) {
            if (!reusable) missing.push(universe + ':' + type + ':' + slot.tier + ':' + slot.spot)
          } else {
            const bytes = bytesFor(from), hash = digest(bytes)
            if (fromApproved && hash !== match?.sha256) throw new Error('An approved Cyberpunk reference changed.')
            const file = fromApproved ? slashed(relative(actorPath, from)) : 'references/ranker-' +
              member.id + '-' + hash.slice(0, 12) + extname(from).toLowerCase()
            if (!fromApproved) {
              const to = contentDestination(work, join(actorPath, file))
              if (existsSync(to) && digest(readFileSync(normalSourceFile(work, to))) !== hash) {
                throw new Error('An existing Ranker reference differs from its pinned checksum.')
              }
              if (!existsSync(to)) { writeNew(to, bytes); copied.add(to) }
            }
            entry.rankerReference = file
            referencesAdded[type]!++
            if (!old) record.references = [{ kind: 'art', file, sha256: hash, bytes: bytes.length, source: fromApproved ? 'cyberpunk-approved' : 'ranker' }]
          }
        }
        if (!old) {
          newActors[type]!++
          const base = { schemaVersion: 1, id: member.identity, name: member.name, key, rankerTier: slot.tier, castRevision: revision }
          const uma = { id: anchor.identity, name: anchor.name, tier: slot.tier, order }
          const data = role === 'characters' ? { ...base, kind: 'playable-cast-character', uma, characterId: member.characterId, outfitId: member.outfitId }
            : { ...base, kind: 'enemy-cast-character', game: universe, app: role, uma,
                role: role === 'bosses' ? 'boss' : 'lieutenant', species: laneOf[type], franchise: member.franchise }
          writeNew(join(actorPath, 'character.json'), { ...data, references: record.references ?? [] })
          if (universe === 'high-fantasy') {
            writeNew(join(actorPath, 'active-study.json'), { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false })
            writeNew(join(actorPath, 'v001', 'manifest.json'), { schemaVersion: 1, characterNames: { [key]: member.name }, fullBodyAssets: [] })
          }
          writeNew(join(actorPath, 'brief.md'), '# ' + member.name + '\n\nUse character.json for the starter reference. This is an authoring input, not an approved look. Save new studies in versioned folders.\n')
        }
        return { type, entry }
      })
      for (const { type, entry } of party) {
        if (universe !== 'farm-life') entry.links = party.filter(other => other.type !== type).map(other => ({
          type: other.type, id: other.type === 'characters' ? other.entry.key : other.entry.identity,
          name: other.entry.name,
          label: other.type === 'characters' ? 'Uma' : other.type === 'bosses' ? universe === 'high-fantasy' ? 'Human' : 'Boss' : lieutenantAlbums[other.type].singular,
        }))
        index.albums[type]!.push(entry)
      }
    }
    const retired = (map: Map<string, AlbumMember>) => [...map.values()].filter(entry => !picked.has(entry.identity)).sort((a, b) => a.name.localeCompare(b.name))
    const unranked = retired(existing.characters)
    index.albums.characters!.push(...unranked)
    if (index.albums.bosses) {
      index.albums.bosses.push(...retired(existing.bosses))
      index.albums.lieutenants = [...lieutenantRoutes.flatMap(type => index.albums[type]!), ...retired(existing.lieutenants)]
    }
    const next = encode(index)
    if (!existsSync(indexPath) || readFileSync(indexPath, 'utf8').replace(/\r\n/g, '\n') !== next) indices.set(indexPath, next)
    report.push({ universe, ranked: definitions.map(type => ({ album: type, total: slots.length })), unranked: unranked.length, newActors, referencesAdded })
  }
  if (missing.length) throw new Error('Missing normal starter images for ' + missing.join(', ') + '. No album files were changed.')
  if (options.check && (newFiles.size || indices.size)) throw new Error('The local gallery differs from the finalized Ranker plan.')
  if (!options.dryRun && !options.check) {
    for (const [file, bytes] of newFiles) {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, bytes, { flag: 'wx' })
    }
    for (const [file, data] of indices) {
      mkdirSync(dirname(file), { recursive: true })
      const temp = file + '.' + randomUUID() + '.tmp'
      writeFileSync(temp, data, { flag: 'wx' })
      renameSync(temp, file)
    }
  }
  return { revision, publishedAt, lanes: summary, universes: report, newFiles: newFiles.size, copiedImages: copied.size, changedIndices: indices.size }
}
