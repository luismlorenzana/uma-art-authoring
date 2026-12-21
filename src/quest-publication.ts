import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { rosterPath } from './workspace-layout.mjs'
import { join, relative, resolve, sep } from 'node:path'
import { decodePortraitPNG, composePortraitRGBA } from '../albums/portrait-pixels.mjs'
import { encodePortraitPNG } from '../albums/encode-portrait-png.mjs'
import type { DerivedRetirements } from './derived-retirements.js'
import { pngSize } from './lib.js'
import { digest, normalSourceFile, row } from './private-art.js'
import { albumIndexFile, isSafeAlbumFolder, rankedAlbums, safeAlbumId } from './ranker-album-data.js'

const roles = { characters: 'uma', bosses: 'human', elves: 'elf', tieflings: 'devil', aasimar: 'angel' } as const
type Role = typeof roles[keyof typeof roles]
type Row = Record<string, unknown>
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''
const sha = /^[a-f0-9]{64}$/
const pixelHash = (pixels: Uint8ClampedArray) => digest(Buffer.from(pixels.buffer, pixels.byteOffset, pixels.byteLength))
const approved = (value: unknown) => {
  const stamp = row(value ?? {})
  return stamp.status === 'approved' && stamp.by === 'owner' && /^\d{4}-\d{2}-\d{2}$/.test(text(stamp.on))
}
const title = (id: string) => id.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
interface Actor { id: string; name: string; key: string; role: Role; folder: string }
interface Asset { actorId: string; name: string; title: string; path: string; sha256: string; bytes: number; width: number; height: number }

interface QuestPublicationScope {
  officialIds: ReadonlySet<string>
  rankerRevision: number
  installedRoster?: string
}

export async function planQuestPublication(authoring: string, retired: DerivedRetirements, scope: QuestPublicationScope) {
  if (scope.officialIds.size !== 200) throw new Error('Quest publication requires the current official Ranker placements')
  const stable = Boolean(scope.installedRoster)
  const root = realpathSync(scope.installedRoster ?? rosterPath(authoring, 'high-fantasy'))
  const selections = new Map<string, string>()
  const read = (file: string, optional = false) => {
    if (optional && !existsSync(file)) return {}
    const path = normalSourceFile(root, file)
    const bytes = readFileSync(path)
    selections.set(path, digest(bytes))
    return row(JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')))
  }
  const study = (home: string) => {
    const active = text(read(join(home, 'active-study.json'), true).activeVersion)
    if (!active) return { dir: home, manifest: {} }
    if (!/^v\d+$/.test(active)) throw new Error('Invalid Quest study selection')
    const dir = join(home, active)
    return { dir, manifest: read(join(dir, 'manifest.json')) }
  }
  const source = (dir: string, name: unknown, expected: unknown) => {
    if (!sha.test(text(expected)) || !text(name).endsWith('.png') || !text(name)) throw new Error('Quest art approval is missing an exact PNG hash')
    const path = normalSourceFile(root, resolve(dir, text(name)))
    if (stable) {
      const [area, actor, ...tail] = relative(root, path).split(sep)
      const owner = relative(root, dir).split(sep)[1]
      if (area !== 'actors' || actor !== owner || tail.some(part => /^(?:archive|history|retired)$/i.test(part))) {
        throw new Error('A Quest art approval leaves its current actor album')
      }
    }
    const bytes = readFileSync(path)
    const size = pngSize(bytes)
    if (!size || digest(bytes) !== expected) throw new Error('Quest art PNG differs from its approval')
    return { bytes, ...size }
  }

  const index = read(join(root, stable ? 'ranker/character-index.json' : 'cast/' + albumIndexFile))
  const albums = stable ? {} : row(index.albums)
  if (index.kind !== 'ranker-albums' || index.schemaVersion !== 1) throw new Error('Quest needs its current ranked albums before publishing')
  const roster = new Map<string, Actor>()
  if (stable) {
    if (index.actorLayout !== 'stable-id' || index.franchiseRevision !== scope.rankerRevision) {
      throw new Error('Refresh the installed Quest Ranker index before publishing')
    }
    for (const board of rows(index.officialBoards)) for (const record of rows(board.members)) {
      const actor = text(record.identity), role = roles[record.album as keyof typeof roles] ??
        (record.album === 'franchise' ? 'uma' : undefined)
      if (!role || !safeAlbumId(actor) || !safeAlbumId(record.key) || !text(record.name) ||
          record.folder !== 'actors/' + actor || !scope.officialIds.has(actor) || roster.has(actor)) {
        throw new Error('The installed Quest roster differs from the official publication scope')
      }
      roster.set(actor, { id: actor, name: text(record.name), role, key: text(record.key), folder: join(root, 'actors', actor) })
    }
    if (roster.size !== scope.officialIds.size) throw new Error('An official Quest album is missing')
  }
  const excluded = new Set<string>()
  for (const type of rankedAlbums) {
    for (const record of rows(albums[type])) {
      if (!scope.officialIds.has(text(record.identity))) {
        excluded.add(text(record.identity))
        excluded.add(text(record.key))
        continue
      }
      if (!safeAlbumId(record.identity) || !safeAlbumId(record.key) || !text(record.name) || !isSafeAlbumFolder(record.folder, type, record.identity) || roster.has(record.identity)) {
        throw new Error('Invalid or duplicate Quest album member')
      }
      roster.set(record.identity, { id: record.identity, name: text(record.name), role: roles[type], key: record.key, folder: join(root, text(record.folder)) })
    }
  }
  const output = new Map<string, Asset[]>(), media = new Map<string, Buffer>(), baseHashes = new Set<string>()
  const counts = { base: 0, neutral: 0, flattened: 0, composed: 0, splash: 0, sprite: 0 }
  const add = (actor: Actor, category: string, id: string, label: string, bytes: Buffer, width: number, height: number) => {
    if (!safeAlbumId(id) || !label || !width || !height) throw new Error('Quest album asset has an invalid identity or dimensions')
    const sha256 = digest(bytes), folder = `uma-quest/${actor.role}/${category}`
    if ((category === 'expressions' && retired.expressions.has(sha256)) || (category === 'sprites' && retired.sprites.has(sha256)) ||
        (category === 'splash-art' && retired.splashes.has(sha256))) return false
    const path = `${folder}/images/${id}.${sha256.slice(0, 16)}.png`
    if (media.has(path)) throw new Error('Duplicate Quest album object')
    media.set(path, bytes)
    const assets = output.get(folder) ?? []
    assets.push({ actorId: actor.id, name: actor.name, title: label, path, sha256, bytes: bytes.length, width, height })
    output.set(folder, assets)
    return true
  }
  const base = (actor: Actor, dir: string, asset: Row) => {
    if (retired.baseArt.has(text(asset.sha256))) return
    const image = source(dir, asset.image, asset.sha256)
    if (image.width !== asset.width || image.height !== asset.height) throw new Error('Approved Quest wardrobe dimensions changed')
    const key = actor.id + '/' + asset.sha256
    if (baseHashes.has(key)) return
    add(actor, 'base-art', text(asset.id), text(asset.title) || title(text(asset.outfit ?? asset.look)), image.bytes, image.width, image.height)
    baseHashes.add(key)
    counts.base++
  }
  // Registered wardrobe plates and the independently selected exact owner-approved neutral studies.
  const shared = stable ? [] : [['approved', 'uma'], ['enemies/approved', 'human'], ['enemies/lieutenants/approved', 'elf']] as const
  for (const [folder, role] of shared) {
    const dir = join(root, folder)
    for (const asset of rows(read(join(dir, 'manifest.json')).assets)) {
      if (!approved(asset.approval) || asset.ownerApproved !== true ||
          excluded.has(text(asset.unitId)) || excluded.has(text(asset.characterKey))) continue
      const actor = role === 'uma' ? [...roster.values()].find(member => member.role === 'uma' && member.key === asset.characterKey) : roster.get(text(asset.unitId))
      if (!actor || (role === 'elf' ? !['elf', 'devil', 'angel'].includes(actor.role) : actor.role !== role)) throw new Error('An approved wardrobe plate has no role in the current Quest cast')
      base(actor, dir, asset)
    }
  }
  const layers = new Map<string, Awaited<ReturnType<typeof decodePortraitPNG>>>()
  for (const actor of roster.values()) {
    const selected = study(actor.folder)
    for (const asset of rows(selected.manifest.fullBodyAssets)) if (approved(asset.approval) && asset.ownerApproved === true) base(actor, selected.dir, asset)

    const { dir, manifest } = study(join(actor.folder, 'dialogue-portraits'))
    if (approved(manifest.approval) && manifest.ownerApproved === true) {
      if (manifest.actorId !== actor.id) throw new Error('Quest expression approval belongs to another actor')
      for (const set of rows(manifest.assets)) {
        if (!approved(set.neutralApproval) || set.neutralOwnerApproved !== true) continue
        if (retired.expressions.has(text(set.baseSha256))) continue
        const neutral = source(dir, set.base, set.baseSha256)
        const decoded = await decodePortraitPNG(neutral.bytes), pin = row(set.neutralApproval)
        if (set.baseSha256 !== pin.sha256 || pixelHash(decoded.data) !== pin.rgbaSha256 ||
            decoded.width !== set.width || decoded.height !== set.height) throw new Error('Approved Quest neutral recipe differs')
        const outfit = text(set.outfit)
        if (!safeAlbumId(outfit)) throw new Error('Invalid Quest expression outfit')
        const label = title(outfit), stem = actor.id + '-' + outfit
        add(actor, 'expressions', stem + '-neutral', label + ' · Neutral', neutral.bytes, decoded.width, decoded.height)
        counts.neutral++
        for (const state of rows(set.outputs)) {
          if (!approved(state.approval) || state.ownerApproved !== true) continue
          const mood = text(state.expression)
          if (!safeAlbumId(mood) || mood === 'neutral' || !sha.test(text(state.rgbaSha256))) throw new Error('Quest expression is missing an approved state hash')
          let bytes: Buffer
          if (state.image) {
            bytes = source(dir, state.image, state.imageSha256).bytes
            const exact = await decodePortraitPNG(bytes)
            if (exact.width !== decoded.width || exact.height !== decoded.height || pixelHash(exact.data) !== state.rgbaSha256) {
              throw new Error('The stored Quest expression pixels differ from their approval')
            }
          } else {
            const faceFile = text(state.face)
            const face = rows(manifest.faces).find(layer => layer.sha256 === state.faceSha256 && layer.file === faceFile &&
              layer.expression === mood && (!Array.isArray(layer.outfitScope) || layer.outfitScope.includes(outfit)))
            if (!face || face.ownerApproved !== true || !approved(face.approval)) throw new Error('Quest expression is missing its approved face layer')
            let pixels = layers.get(text(face.sha256))
            if (!pixels) {
              pixels = await decodePortraitPNG(source(dir, face.file, face.sha256).bytes)
              layers.set(text(face.sha256), pixels)
            }
            const at = row(state.position ?? set.position)
            const rgba = composePortraitRGBA(decoded, pixels, { x: at.x, y: at.y })
            if (pixelHash(rgba) !== state.rgbaSha256) throw new Error('The reconstructed Quest expression pixels differ from their approval')
            bytes = encodePortraitPNG(decoded.width, decoded.height, rgba)
            if (pixelHash((await decodePortraitPNG(bytes)).data) !== state.rgbaSha256) throw new Error('The Quest expression PNG changed approved pixels')
          }
          if (add(actor, 'expressions', stem + '-' + mood, label + ' · ' + title(mood), bytes, decoded.width, decoded.height)) {
            if (state.image) counts.flattened++
            else counts.composed++
          }
        }
      }
    }
    const categoryRoot = actor.role === 'uma' ? root : join(root, actor.role === 'human' ? 'enemies' : 'enemies/lieutenants')
    const spriteHome = stable || actor.folder === join(root, 'franchise-cast', actor.id) ? join(actor.folder, 'character-sprites')
      : join(categoryRoot, 'categories/character-sprites/characters', actor.role === 'uma' ? actor.key : actor.id)
    for (const [home, category, field, count] of [[join(actor.folder, 'splash-art'), 'splash-art', 'assets', 'splash'],
      [spriteHome, 'sprites', 'fullBodyAssets', 'sprite']] as const) {
      const selected = study(home)
      const retiredCategory = category === 'sprites' ? retired.sprites : retired.splashes
      for (const asset of rows(selected.manifest[field])) {
        if (!approved(asset.approval) || retiredCategory.has(text(asset.sha256))) continue
        const image = source(selected.dir, asset.image, asset.sha256)
        if (image.width !== asset.width || image.height !== asset.height) throw new Error('Approved Quest art dimensions changed')
        if (add(actor, category, text(asset.id), text(asset.title) || title(text(asset.outfit ?? asset.scene ?? asset.id)), image.bytes, image.width, image.height)) counts[count]++
      }
    }
  }
  const catalogs = new Map([...output].map(([folder, assets]) => [folder + '/index.json', {
    schemaVersion: 1, kind: 'uma-art-catalog', assets,
  }]))
  if (!catalogs.size) throw new Error('There are no approved Quest assets to publish')
  const assertCurrent = () => {
    for (const [path, hash] of selections) {
      if (digest(readFileSync(normalSourceFile(root, path))) !== hash) throw new Error('A Quest study or approval changed during publishing. Run the publisher again.')
    }
  }
  return { catalogs, media, counts, assertCurrent }
}
