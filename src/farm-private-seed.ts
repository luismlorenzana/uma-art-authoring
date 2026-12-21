// Farm seeds come from the exact full-size WebPs named by a standard master release.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { contentDestination, digest, fail, hash, identity, jsonFile, list, normalSourceFile, parsePrivatePlan, privateFileOf, row, slotOf, type PrivateArtAsset } from './private-art.js'

export const FARM_PRIVATE_UNIVERSE = 'farm-life'
export const FARM_PRIVATE_COLLECTION = 'farm-runtime'
export const FARM_PRIVATE_BUCKET = 'uma-farm-content'

export function farmSplashSeedPlan(releasePath: string, version: string, actor?: string) {
  const root = resolve(releasePath)
  if (ownerPrivatePath(root) || (actor !== undefined && !identity(actor))) fail('INVALID_FARM_SEED_ROOT')
  const manifest = row(jsonFile(normalSourceFile(root, 'manifest.json')))
  if (manifest.version !== version || !/^[a-f0-9]{12}$/.test(version)) fail('FARM_RELEASE_VERSION_MISMATCH')
  const known = new Map(list(manifest.files).map(value => {
    const file = row(value)
    return [file.path, file]
  }))
  const verified = (path: string) => {
    const file = known.get(path)
    if (!file || !hash(file.sha256)) fail('INVALID_FARM_RELEASE_FILE')
    const bytes = readFileSync(normalSourceFile(root, path))
    if (bytes.length !== file.bytes || digest(bytes) !== file.sha256) fail('FARM_RELEASE_FILE_CHANGED')
    return bytes
  }
  const json = (path: string) => row(JSON.parse(verified(path).toString('utf8')))
  if (typeof manifest.art !== 'string' || !/^data\/art\.[a-f0-9]+\.json$/.test(manifest.art)) fail('INVALID_FARM_ART_INDEX')
  const illustrations = row(json(manifest.art).illustrations)
  const characterNames = new Map<string, string>()
  const sets = row(manifest.sets)
  if (typeof sets.characters === 'string' && /^data\/characters\.[a-f0-9]+\.json$/.test(sets.characters)) {
    const characters = row(JSON.parse(verified(sets.characters).toString('utf8')))
    for (const value of list(characters.items)) {
      const character = row(value)
      if (typeof character.id === 'number' && typeof character.name === 'string') characterNames.set(String(character.id), character.name)
    }
  }
  const byHash = new Map<string, { asset: PrivateArtAsset; path: string; title: string; character: string }>()
  for (const [actorId, path] of Object.entries(illustrations).sort(([a], [b]) => a.localeCompare(b))) {
    if (!identity(actorId) || typeof path !== 'string' || !/^art\/illustrations\/[a-z0-9-]+\.[a-f0-9]+\.json$/.test(path)) fail('INVALID_FARM_ILLUSTRATIONS')
    const album = json(path)
    if (album.universe !== FARM_PRIVATE_UNIVERSE || (actor && actorId !== actor)) continue
    for (const value of list(album.scenes)) {
      const scene = row(value)
      if (!identity(scene.id) || typeof scene.path !== 'string' || !/^art\/illustrations\/[a-z0-9-]+\.[a-f0-9]+\.webp$/.test(scene.path)
        || !hash(scene.sha256) || known.get(scene.path)?.sha256 !== scene.sha256 || known.get(scene.path)?.bytes !== scene.bytes
        || typeof scene.width !== 'number' || typeof scene.height !== 'number') fail('INVALID_FARM_SPLASH')
      if (byHash.has(scene.sha256)) continue // Both books reference the same shared duo picture.
      const key = { id: scene.id, actorId, kind: 'splash' as const }
      const slot = slotOf(FARM_PRIVATE_UNIVERSE, FARM_PRIVATE_COLLECTION, key)
      const asset = { ...key, slot, sourceSha256: scene.sha256, sourceFile: `sources/${slot}.webp`,
        privateFile: privateFileOf(key), width: scene.width, height: scene.height }
      byHash.set(scene.sha256, { asset, path: scene.path, title: typeof scene.title === 'string' ? scene.title : scene.id,
        character: characterNames.get(String(album.characterId)) ?? actorId })
    }
  }
  if (!byHash.size) fail('NO_FARM_SPLASHES')
  const rows = [...byHash.values()], assets = rows.map(entry => entry.asset)
  const plan = parsePrivatePlan({ schemaVersion: 1, kind: 'private-art-plan', universe: FARM_PRIVATE_UNIVERSE,
    collection: FARM_PRIVATE_COLLECTION, pending: 0, actors: [...new Set(assets.map(asset => asset.actorId))], assets })
  return { rows, plan, verified }
}

export function exportFarmSplashSeed(content: string, releasePath: string, destination: string, version: string, actor?: string) {
  const out = contentDestination(content, destination)
  if (existsSync(out)) fail('OUTPUT_ALREADY_EXISTS')
  const { rows, plan, verified } = farmSplashSeedPlan(releasePath, version, actor)
  mkdirSync(join(out, 'sources'), { recursive: true })
  for (const { asset, path } of rows) writeFileSync(join(out, asset.sourceFile), verified(path), { flag: 'wx' })
  writeFileSync(join(out, 'plan.json'), JSON.stringify(plan, null, 2) + '\n', { flag: 'wx' })
  writeFileSync(join(out, 'labels.json'), JSON.stringify(rows.map(({ asset, title, character }) => ({ slot: asset.slot, title, character }))) + '\n', { flag: 'wx' })
  return { version, splashes: plan.assets.length }
}
