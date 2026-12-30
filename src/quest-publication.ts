import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { rosterPath } from './workspace-layout.mjs'
import { join, relative, resolve, sep } from 'node:path'
import type { DerivedRetirements } from './derived-retirements.js'
import { pngSize } from './lib.js'
import { digest, normalSourceFile, row } from './private-art.js'
import { franchiseBoardIds } from './franchise-tiers.js'
import { safeAlbumId } from './ranker-album-data.js'

type Row = Record<string, unknown>
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''
const sha = /^[a-f0-9]{64}$/
const approved = (value: unknown) => {
  const stamp = row(value ?? {})
  return stamp.status === 'approved' && stamp.by === 'owner' && /^\d{4}-\d{2}-\d{2}$/.test(text(stamp.on))
}
const title = (id: string) => id.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
interface Actor { id: string; name: string; key: string; board: string; folder: string }
interface Asset { actorId: string; name: string; title: string; path: string; sha256: string; bytes: number; width: number; height: number }

interface QuestPublicationScope {
  officialIds: ReadonlySet<string>
  rankerRevision: number
  installedRoster?: string
  canon?: { rosterRevision: number; placementRevision: number }
}

export async function planQuestPublication(authoring: string, retired: DerivedRetirements, scope: QuestPublicationScope) {
  if (scope.officialIds.size !== 200) throw new Error('Quest publication requires the current official Ranker placements')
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
    const [area, actor, ...tail] = relative(root, path).split(sep)
    const owner = relative(root, dir).split(sep)[1]
    if (area !== 'actors' || actor !== owner || tail.some(part => /^(?:archive|history|retired)$/i.test(part))) {
      throw new Error('A Quest art approval leaves its current actor album')
    }
    const bytes = readFileSync(path)
    const size = pngSize(bytes)
    if (!size || digest(bytes) !== expected) throw new Error('Quest art PNG differs from its approval')
    return { bytes, ...size }
  }

  const index = read(join(root, 'ranker/character-index.json'))
  if (index.kind !== 'ranker-albums' || index.schemaVersion !== 1) throw new Error('Quest needs its current ranked albums before publishing')
  const roster = new Map<string, Actor>()
  if (index.actorLayout !== 'stable-id' || (scope.canon ?
    index.canonRosterRevision !== scope.canon.rosterRevision || index.canonPlacementRevision !== scope.canon.placementRevision
    : index.franchiseRevision !== scope.rankerRevision)) {
    throw new Error('Refresh the installed Quest Ranker index before publishing')
  }
  for (const record of rows(index.officialBoards)) for (const member of rows(record.members)) {
    const candidate = text(record.id)
    const board = scope.canon ? (/^group-[1-5]$/.test(candidate) ? candidate : undefined) : franchiseBoardIds.find(id => id === candidate)
    const actor = text(member.identity)
    if (!board || !safeAlbumId(actor) || !safeAlbumId(member.key) || !text(member.name) ||
        member.folder !== 'actors/' + actor || !scope.officialIds.has(actor) || roster.has(actor)) {
      throw new Error('The installed Quest roster differs from the official publication scope')
    }
    roster.set(actor, { id: actor, name: text(member.name), board, key: text(member.key), folder: join(root, 'actors', actor) })
  }
  if (roster.size !== scope.officialIds.size) throw new Error('An official Quest album is missing')
  const output = new Map<string, Asset[]>(), media = new Map<string, Buffer>(), baseHashes = new Set<string>()
  const counts = { base: 0, splash: 0 }
  const add = (actor: Actor, category: string, id: string, label: string, bytes: Buffer, width: number, height: number) => {
    if (!safeAlbumId(id) || !label || !width || !height) throw new Error('Quest album asset has an invalid identity or dimensions')
    const sha256 = digest(bytes), folder = `uma-quest/${actor.board}/${category}`
    if (category === 'splash-art' && retired.splashes.has(sha256)) return false
    const path = scope.canon ? ['uma-quest', actor.board, actor.id, category, sha256 + '.png'].join('/') :
      folder + '/images/' + id + '.' + sha256.slice(0, 16) + '.png'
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
  for (const actor of roster.values()) {
    const selected = study(actor.folder)
    for (const asset of rows(selected.manifest.fullBodyAssets)) if (approved(asset.approval) && asset.ownerApproved === true) base(actor, selected.dir, asset)

    const splash = study(join(actor.folder, 'splash-art'))
    for (const asset of rows(splash.manifest.assets)) {
      if (!approved(asset.approval) || retired.splashes.has(text(asset.sha256))) continue
      const image = source(splash.dir, asset.image, asset.sha256)
      if (image.width !== asset.width || image.height !== asset.height) throw new Error('Approved Quest art dimensions changed')
      if (add(actor, 'splash-art', text(asset.id), text(asset.title) || title(text(asset.outfit ?? asset.scene ?? asset.id)), image.bytes, image.width, image.height)) counts.splash++
    }
  }
  const catalogs = new Map([...output].map(([folder, assets]) => {
    const [world, group, category] = folder.split('/')
    return scope.canon ? [folder + '/board-index.json', {
      schemaVersion: 1, kind: 'canon-art-catalog', world, group, category, ...scope.canon, assets,
    }] : [folder + '/index.json', { schemaVersion: 1, kind: 'uma-art-catalog', assets }]
  }))
  if (!catalogs.size) throw new Error('There are no approved Quest assets to publish')
  const assertCurrent = () => {
    for (const [path, hash] of selections) {
      if (digest(readFileSync(normalSourceFile(root, path))) !== hash) throw new Error('A Quest study or approval changed during publishing. Run the publisher again.')
    }
  }
  return { catalogs, media, counts, assertCurrent }
}
