// `pnpm art:albums [<universe>…] [--check]` (P181): rebuilds the local album pages of private authoring from their
// manifests and album.json files: each universe's approved album, its dialogue portraits' and splash art's own pages,
// each character's own album (her active version, named by characters/<key>/active-study.json), the enemy album
// (enemies/approved/, P182), the legacy casual and lieutenant enemy albums (enemies/casual/approved/, P185;
// enemies/lieutenants/approved/, P200), and each enemy app's cast album (<app>/cast/, P200). With --check it
// builds them in memory and says which differ from the files there, writing nothing (exit 1 when any does).
import fs from 'node:fs/promises'
import path from 'node:path'
import { authoring, exists, readJson, writePages } from './lib.mjs'
import { renderUniverseAlbums } from './universe-album.mjs'
import { renderCharacterAlbum } from './character-album.mjs'
import { renderEnemyAlbum } from './enemy-album.mjs'
import { castApps, renderCastAlbum } from './cast-album.mjs'
import { unifiedBosses } from '../src/bosses-layout.mjs'
import { content } from '../paths.mjs'
import { roleCastFolder, rosterDirectories, universeId, rosterPath } from '../src/workspace-layout.mjs'
import { ownerPrivatePath } from '../src/owner-private-boundary.mjs'

const args = process.argv.slice(2).filter((a) => a !== '--')
const check = args.includes('--check')
const named = args.filter((a) => !a.startsWith('--'))
const all = rosterDirectories(content, authoring)
const universes = named.length ? named.map(name => universeId(name) ?? name) : all
for (const u of universes) if (!all.includes(u)) throw new Error(`No universe "${u}" in ${authoring}. There: ${all.join(', ') || 'none'}.`)

/** Each character's active version with an album.json. */
async function characterAlbums(universeDir) {
  const actors = path.join(universeDir, 'actors')
  const root = await exists(actors) ? actors : path.join(universeDir, 'characters'), out = []
  for (const e of await fs.readdir(root, { withFileTypes: true }).catch(() => [])) {
    if (!e.isDirectory() || e.name.startsWith('.') || ownerPrivatePath(e.name)) continue
    const active = path.join(root, e.name, 'active-study.json')
    if (!(await exists(active))) continue
    const { activeVersion } = await readJson(active)
    const dir = path.join(root, e.name, activeVersion ?? '')
    if (/^v\d+$/.test(activeVersion ?? '') && (await exists(path.join(dir, 'album.json')))) out.push(dir)
  }
  return out.sort()
}

let differs = 0
for (const universe of universes) {
  const dir = rosterPath(authoring, universe)
  const pages = [...await renderUniverseAlbums(dir)]
  for (const version of await characterAlbums(dir)) {
    try {
      pages.push(await renderCharacterAlbum(version, { farm: universe === 'farm-life' }))
    } catch (error) {
      if (!check) throw error
      console.error(`${universe}/${path.relative(dir, version)}: album input could not be verified (${error.code ?? error.message})`)
      differs++
    }
  }
  const castFolder = roleCastFolder(universe, dir)
  const collections = [castFolder, castFolder + '/lieutenants']
  if (!unifiedBosses(path.join(dir, castFolder))) collections.push(castFolder + '/casual')
  for (const collection of collections) {
    if (await exists(path.join(dir, collection, 'approved', 'album.json'))) pages.push(await renderEnemyAlbum(dir, collection))
  }
  for (const app of await castApps(dir)) pages.push(await renderCastAlbum(app))
  if (pages.length === 0) { console.log(`${universe}: no album.json, nothing to build`); continue }
  const rel = (f) => path.relative(dir, f).split(path.sep).join('/')
  if (check) {
    for (const p of pages) console.log(`${universe}/${rel(p.file)}: ${p.changed ? 'differs from the file there' : 'identical'}`)
    differs += pages.filter((p) => p.changed).length
  } else {
    const written = await writePages(pages)
    console.log(`${universe}: ${pages.length} page${pages.length === 1 ? '' : 's'}, ${written.length} rewritten${written.length ? `: ${written.map(rel).join(', ')}` : ''}`)
  }
}
if (check && differs) process.exitCode = 1
