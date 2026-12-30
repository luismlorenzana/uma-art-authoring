import { localAlbums } from '../src/album-registry.js'
import { localComponents } from '../src/album-components.js'
import { mkdir, rename, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { mirror } from '../src/lib.js'
import { universeFolders } from '../src/workspace-layout.mjs'
import { baseCatalog, publishedPath, retiredSelection } from '../src/gallery-published.js'
import { platformReader } from '../src/gallery-platform.mjs'

const pinned = localAlbums(mirror)
if (pinned && !process.argv.includes('--import-legacy')) {
  const bindings = localComponents(mirror)
  if (pinned.actors.size !== 600 || pinned.ids.size !== 9600 || bindings?.members.size !== pinned.actors.size) {
    throw Error('Incomplete local selection. Run the album verifier before refreshing.')
  }
  // Rebuild the three ordinary checklists from the selected revisions without fetching old catalogs.
  process.argv = [process.execPath,process.argv[1],'--generate']
  await import('./album-gallery.mjs')
  process.exit(0)
}
const get = await platformReader()
const canon = await get('neutral-roster/v2.json')
const groups = new Map(canon.placements.map(p => [p.soulId, p.group]))
if (groups.size !== 200) throw Error('Incomplete Platform roster')
const root = join(mirror, 'base-art')
await mkdir(root, { recursive: true })
for (const [slug, world] of Object.entries(universeFolders)) {
  const prior = baseCatalog(mirror, slug)
  const albums = {}
  const retiredDigests = new Set(prior?.retiredDigests)
  const seen = new Set()
  for (const group of new Set(groups.values())) {
    if (!/^group-[1-5]$/.test(group)) throw Error('Invalid placement group')
    const board = await get('character-art/' + world + '/' + group + '/base-art/board-index.json')
    if (board.kind !== 'canon-art-catalog' || board.world !== world || board.group !== group ||
        board.category !== 'base-art' || board.rosterRevision !== canon.rosterRevision ||
        board.placementRevision !== canon.placementRevision) throw Error('Board and roster disagree')
    for (const asset of board.assets) {
      const { actorId, sha256, path, title, outfit } = asset
      if (groups.get(actorId) !== group || path !== publishedPath(world, actorId, group, sha256) ||
          seen.has(path)) throw Error('Unexpected or duplicate Base Art record')
      seen.add(path)
      // Carry forward local labels and file hints only for the same actor and exact bytes.
      const hint = prior?.albums[actorId]?.find(item => item.sha256 === sha256)
      const look = { path, sha256, title, outfit: hint?.outfit ?? outfit, number: hint?.number, source: hint?.source }
      if (retiredSelection(world, asset) || retiredSelection(world, look)) retiredDigests.add(sha256)
      if (!retiredDigests.has(sha256)) (albums[actorId] ??= []).push(look)
    }
  }
  if (Object.keys(albums).length !== groups.size) throw Error('Incomplete Base Art boards for ' + world)
  const file = join(root, world + '.json')
  const temp = file + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temp, JSON.stringify({ updated: new Date().toISOString(), albums, retiredDigests: [...retiredDigests] }))
    await rename(temp, file)
  } finally { await rm(temp, { force: true }) }
  console.log(world, Object.keys(albums).length, 'albums,', seen.size, 'published looks')
}
