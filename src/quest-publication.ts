import { rosterPath } from './workspace-layout.mjs'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { decodePortraitPNG, composePortraitRGBA } from '../albums/portrait-pixels.mjs'
import { encodePortraitPNG } from '../albums/encode-portrait-png.mjs'
import { pngSize } from './lib.js'
import { digest, normalSourceFile, row } from './private-art.js'
import { albumIndexFile, isSafeAlbumFolder, questCharacterFolder, rankedAlbums, safeAlbumId } from './ranker-album-data.js'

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

export async function planQuestPublication(authoring: string, { allowEmpty = false } = {}) {
  const root = realpathSync(rosterPath(authoring, 'high-fantasy'))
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
    const bytes = readFileSync(normalSourceFile(root, resolve(dir, text(name))))
    const size = pngSize(bytes)
    if (!size || digest(bytes) !== expected) throw new Error('Quest art PNG differs from its approval')
    return { bytes, ...size }
  }

  const index = read(join(root, 'cast', albumIndexFile)), albums = row(index.albums)
  if (index.kind !== 'ranker-albums' || index.schemaVersion !== 1) throw new Error('Quest needs its current ranked albums before publishing')
  const roster = new Map<string, Actor>()
  for (const type of rankedAlbums) {
    for (const record of rows(albums[type])) {
      if (!safeAlbumId(record.identity) || !safeAlbumId(record.key) || !text(record.name) || !isSafeAlbumFolder(record.folder, type, record.identity) || roster.has(record.identity)) {
        throw new Error('Invalid or duplicate Quest album member')
      }
      roster.set(record.identity, { id: record.identity, name: text(record.name), role: roles[type], key: record.key, folder: join(root, text(record.folder)) })
    }
  }
  for (const board of rows(index.franchiseBoards)) for (const record of rows(board.members)) {
    if (record.album !== 'franchise' || roster.has(text(record.identity))) continue
    if (!safeAlbumId(record.identity) || !safeAlbumId(record.key) || !text(record.name) || !isSafeAlbumFolder(record.folder, 'franchise')) {
      throw new Error('Invalid Quest franchise member')
    }
    // Use the existing Platform source feed. Its public board catalogs select by stable actor ID.
    roster.set(record.identity, { id: record.identity, name: text(record.name), role: 'uma', key: record.key, folder: join(root, text(record.folder)) })
  }
  const output = new Map<string, Asset[]>(), media = new Map<string, Buffer>(), baseHashes = new Set<string>()
  const counts = { base: 0, neutral: 0, flattened: 0, composed: 0, splash: 0, sprite: 0 }
  const add = (actor: Actor, category: string, id: string, label: string, bytes: Buffer, width: number, height: number) => {
    if (!safeAlbumId(id) || !label || !width || !height) throw new Error('Quest album asset has an invalid identity or dimensions')
    const sha256 = digest(bytes), folder = `uma-quest/${actor.role}/${category}`
    const path = `${folder}/images/${id}.${sha256.slice(0, 16)}.png`
    if (media.has(path)) throw new Error('Duplicate Quest album object')
    media.set(path, bytes)
    const assets = output.get(folder) ?? []
    assets.push({ actorId: actor.id, name: actor.name, title: label, path, sha256, bytes: bytes.length, width, height })
    output.set(folder, assets)
  }
  const base = (actor: Actor, dir: string, asset: Row) => {
    const image = source(dir, asset.image, asset.sha256)
    if (image.width !== asset.width || image.height !== asset.height) throw new Error('Approved Quest wardrobe dimensions changed')
    const key = actor.id + '/' + asset.sha256
    if (baseHashes.has(key)) return
    add(actor, 'base-art', text(asset.id), text(asset.title) || title(text(asset.outfit ?? asset.look)), image.bytes, image.width, image.height)
    baseHashes.add(key)
    counts.base++
  }
  // Registered wardrobe plates and the independently selected exact owner-approved neutral studies.
  for (const [folder, role] of [['approved', 'uma'], ['enemies/approved', 'human'], ['enemies/lieutenants/approved', 'elf']] as const) {
    const dir = join(root, folder)
    for (const asset of rows(read(join(dir, 'manifest.json'), true).assets)) {
      if (!approved(asset.approval) || asset.ownerApproved !== true) continue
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
            counts.flattened++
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
            counts.composed++
          }
          add(actor, 'expressions', stem + '-' + mood, label + ' · ' + title(mood), bytes, decoded.width, decoded.height)
        }
      }
    }
    const categoryRoot = actor.role === 'uma' ? root : join(root, actor.role === 'human' ? 'enemies' : 'enemies/lieutenants')
    const spriteHome = actor.folder === join(root, questCharacterFolder(actor.id)) ? join(actor.folder, 'character-sprites')
      : join(categoryRoot, 'categories/character-sprites/characters', actor.role === 'uma' ? actor.key : actor.id)
    for (const [home, category, field, count] of [[join(actor.folder, 'splash-art'), 'splash-art', 'assets', 'splash'],
      [spriteHome, 'sprites', 'fullBodyAssets', 'sprite']] as const) {
      const selected = study(home)
      for (const asset of rows(selected.manifest[field])) {
        if (!approved(asset.approval)) continue
        const image = source(selected.dir, asset.image, asset.sha256)
        if (image.width !== asset.width || image.height !== asset.height) throw new Error('Approved Quest art dimensions changed')
        add(actor, category, text(asset.id), text(asset.title) || title(text(asset.outfit ?? asset.scene ?? asset.id)), image.bytes, image.width, image.height)
        counts[count]++
      }
    }
  }
  const catalogs = new Map([...output].map(([folder, assets]) => [folder + '/index.json', {
    schemaVersion: 1, kind: 'uma-art-catalog', assets,
  }]))
  if (!catalogs.size && !allowEmpty) throw new Error('There are no approved Quest assets to publish')
  const assertCurrent = () => {
    for (const [path, hash] of selections) {
      if (digest(readFileSync(normalSourceFile(root, path))) !== hash) throw new Error('A Quest study or approval changed during publishing. Run the publisher again.')
    }
  }
  return { catalogs, media, counts, assertCurrent }
}
