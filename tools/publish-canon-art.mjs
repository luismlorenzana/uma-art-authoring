import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { authoring, platform, platformContent } from '../paths.mjs'
import { approvedDir, keyOf, pngSize, readCollection } from '../src/lib.js'
import { portraitsDir, readPortraits } from '../src/portraits.js'
import { normalSourceFile, digest } from '../src/private-art.js'
import { parseDerivedRetirements, derivedRetirementIndex } from '../src/derived-retirements.js'
import { planQuestPublication } from '../src/quest-publication.ts'
import { rosterPath, universeFolders, universeId } from '../src/workspace-layout.mjs'

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  all: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, verify: { type: 'boolean' }, only: { type: 'string' },
  category: { type: 'string' }, portraits: { type: 'boolean' }, 'no-release': { type: 'boolean' },
} })
const worlds = [...new Set(values.all ? Object.keys(universeFolders) : positionals.map(universeId))]
if (!worlds.length || worlds.some(world => !world)) throw new Error('Choose the canon art game to publish.')
const groupName = /^group-[1-5]$/
const soulId = /^soul-[a-f0-9-]{36}$/
const names = new Set(values.only?.split(',').map(x => x.trim()).filter(Boolean) ?? [])
const category = values.portraits ? 'expressions' : ({
  'character-sprites': 'sprites', 'combat-sprites': 'sprites', 'duo-splash': 'duos',
})[values.category] ?? values.category
const platformRanker = join(platformContent, 'authoring/ranker')
const canon = JSON.parse(readFileSync(normalSourceFile(platformRanker, join(platformRanker, 'neutral-roster/editions-v2.json')), 'utf8'))
const placement = new Map(canon.placements.map(slot => [[slot.group, 'T' + slot.tier, slot.slot].join('/'), slot.soulId]))
const revision = { rosterRevision: canon.rosterRevision, placementRevision: canon.placementRevision }
const { bucketURL, cloudClient, query, mapLimit } = await import(pathToFileURL(resolve(platform, 'scripts/storage/cloud.mjs')))
const bucket = 'uma-platform-content'
const cloud = cloudClient()
const object = key => bucketURL(bucket) + '/o/' + encodeURIComponent(key)
const meta = key => cloud(query(object(key), { fields: 'generation,size' })).catch(error => {
  if (error.status === 404) return null
  throw error
})
const read = (key, generation) => cloud(query(object(key), { alt: 'media', ...(generation && { ifGenerationMatch: generation }) }), { binary: true })
const put = (key, body, generation, contentType) => cloud(query('https://storage.googleapis.com/upload/storage/v1/b/' + bucket + '/o',
  { uploadType: 'media', name: key, ifGenerationMatch: generation }), { method: 'POST', body, contentType })
const imageName = /^character-art\/(?:uma-farm|uma-quest|uma-cyberpunk)\/group-[1-5]\/soul-[a-f0-9-]{36}\/(?:base-art|expressions|splash-art|sprites|duos)\/[a-f0-9]{64}\.png$/

async function catalogOf(universe) {
  const world = universeFolders[universe], root = rosterPath(authoring, universe)
  const indexPath = normalSourceFile(root, join(root, 'ranker/character-index.json'))
  const indexBody = readFileSync(indexPath), index = JSON.parse(indexBody)
  if (index.canonRosterRevision !== revision.rosterRevision || index.canonPlacementRevision !== revision.placementRevision) {
    throw new Error('The installed art roster is missing its current canon placement.')
  }
  const actors = new Map(), byLabel = new Map()
  for (const board of index.officialBoards ?? []) for (const member of board.members) {
    if (!groupName.test(board.id) || !soulId.test(member.identity) || actors.has(member.identity) ||
        placement.get([board.id, member.tier, member.spot].join('/')) !== member.identity) throw new Error('An art placement differs from canon.')
    const current = { ...member, group: board.id }
    actors.set(member.identity, current)
    for (const label of [member.identity, member.name, keyOf(member.name)]) byLabel.set(label, current)
  }
  if (actors.size !== 200) throw new Error('The official art roster is incomplete.')
  const media = new Map(), catalogs = new Map()
  const want = (actor, slot, kind) => (!category || category === kind) &&
    (!names.size || names.has(actor.identity) || names.has(actor.name) || names.has(slot))
  const retireKey = 'character-art/' + world + '/' + derivedRetirementIndex
  const retirement = await meta(retireKey)
  const retired = parseDerivedRetirements(retirement ? Buffer.from(await read(retireKey, retirement.generation)).toString('utf8') : null, universe)
  let assertStudy = () => {}
  if (universe === 'high-fantasy') {
    const plan = await planQuestPublication(authoring, retired, { officialIds: new Set(actors.keys()),
      rankerRevision: revision.placementRevision, canon: revision, installedRoster: root })
    assertStudy = plan.assertCurrent
    for (const [key, record] of plan.catalogs) {
      const assets = record.assets.filter(asset => want(actors.get(asset.actorId), asset.title, record.category))
      if (!assets.length) continue
      catalogs.set(key, { ...record, assets })
      for (const asset of assets) media.set(asset.path, plan.media.get(asset.path))
    }
  } else {
    const add = (piece, kind, slot, file) => {
      const actor = byLabel.get(piece.character)
      if (!actor || !want(actor, slot, kind)) return
      const withdrawn = kind === 'expressions' ? retired.expressions : kind === 'sprites' ? retired.sprites :
        kind === 'splash-art' || kind === 'duos' ? retired.splashes : retired.baseArt
      if (withdrawn.has(piece.sha256)) return
      const bytes = readFileSync(normalSourceFile(root, file))
      const png = pngSize(bytes)
      if (!png || png.width !== piece.width || png.height !== piece.height || digest(bytes) !== piece.sha256) {
        throw new Error('An approved image differs from its recorded selection.')
      }
      const path = [world, actor.group, actor.identity, kind, piece.sha256 + '.png'].join('/')
      const key = [world, actor.group, kind, 'board-index.json'].join('/')
      const catalog = catalogs.get(key) ?? { schemaVersion: 1, kind: 'canon-art-catalog', world, group: actor.group,
        category: kind, ...revision, assets: [] }
      if (catalog.assets.some(asset => asset.path === path)) return
      catalog.assets.push({ actorId: actor.identity, name: actor.name, title: piece.title ?? slot, outfit: slot,
        path, sha256: piece.sha256, bytes: bytes.length, width: png.width, height: png.height })
      media.set(path, bytes)
      catalogs.set(key, catalog)
    }
    if (values.portraits) {
      const set = readPortraits(universe, portraitsDir(universe))
      if (set.problems.length) throw new Error('An active expression selection has invalid approval records.')
      for (const piece of [...set.bases, ...set.faces, ...set.portraits]) {
        add(piece, 'expressions', piece.outfit ?? piece.expression, piece.file)
      }
    } else {
      const dir = approvedDir(universe)
      const local = readCollection(universe, dir)
      for (const look of local.looks) {
        const kind = look.duo ? 'duos' : look.kind === 'splash' ? 'splash-art' : look.category ? 'sprites' : 'base-art'
        add(look, kind, look.outfit, resolve(dir, look.image))
      }
    }
  }
  const verifyInputs = async () => {
    assertStudy()
    if (!readFileSync(indexPath).equals(indexBody) ||
        ((await meta(retireKey))?.generation ?? null) !== (retirement?.generation ?? null)) {
      throw new Error('The placement or approved retirement policy changed during publishing.')
    }
  }
  return { world, catalogs, media, verifyInputs }
}

for (const universe of worlds) {
  const { world, catalogs, media, verifyInputs } = await catalogOf(universe)
  console.log(JSON.stringify({ world, catalogs: catalogs.size, approvedImages: media.size, dryRun: Boolean(values['dry-run']) }))
  if (values['dry-run']) continue
  if (!catalogs.size) throw new Error('No approved art matches this publication scope.')
  await mapLimit([...media], 16, async ([path, bytes]) => {
    const key = 'character-art/' + path
    if (!imageName.test(key) || !bytes) throw new Error('An approved image leaves the canon storage layout.')
    const snapshot = await meta(key)
    if (snapshot && digest(Buffer.from(await read(key, snapshot.generation))) === digest(bytes)) return
    if (snapshot || values.verify) throw new Error('A canon image is missing or different.')
    await put(key, bytes, '0', 'image/png')
    if (digest(Buffer.from(await read(key))) !== digest(bytes)) throw new Error('A canon art upload failed readback.')
  })
  await verifyInputs()
  for (const [path, next] of catalogs) {
    const key = 'character-art/' + path
    const previous = await meta(key)
    const old = previous ? JSON.parse(Buffer.from(await read(key, previous.generation))) : null
    if (old && (old.kind !== 'canon-art-catalog' || old.rosterRevision !== next.rosterRevision || old.placementRevision !== next.placementRevision)) {
      throw new Error('A canon catalog changed its roster revision.')
    }
    const update = new Map((old?.assets ?? []).map(asset => [asset.path, asset]))
    for (const asset of next.assets) update.set(asset.path, asset)
    const result = Buffer.from(JSON.stringify({ ...next, assets: [...update.values()] }) + '\n')
    if (values.verify) {
      if (!old || next.assets.some(asset => !(old.assets ?? []).some(prior => prior.path === asset.path && prior.sha256 === asset.sha256))) {
        throw new Error('A verified canon catalog is missing approved art.')
      }
      continue
    }
    await put(key, result, previous?.generation ?? '0', 'application/json')
    if (!Buffer.from(await read(key)).equals(result)) throw new Error('A canon catalog failed readback.')
  }
}
