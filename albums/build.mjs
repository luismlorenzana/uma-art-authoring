// `pnpm art:albums [<universe>…] [--check]`: rebuilds the local album pages of private authoring from their
// manifests and album.json files: each universe's approved album, its dialogue portraits' and splash art's own pages,
// and each character's own album (her active version, named by active-study.json). With --check it
// builds them in memory and says which differ from the files there, writing nothing (exit 1 when any does).
import fs from 'node:fs/promises'
import path from 'node:path'
import { authoring, exists, readJson, writePages } from './lib.mjs'
import { renderUniverseAlbums } from './universe-album.mjs'
import { renderCharacterAlbum } from './character-album.mjs'
import { content } from '../paths.mjs'
import { canonicalWorkspace, enemiesRoot, rosterDirectories, universeId, rosterPath } from '../src/workspace-layout.mjs'
import { enemyUnits, rosterProblems } from '../src/one-roster.mjs'
import { ownerPrivatePath } from '../src/owner-private-boundary.mjs'

const args = process.argv.slice(2).filter((a) => a !== '--')
const check = args.includes('--check')
const named = args.filter((a) => !a.startsWith('--'))
// Reviewed character albums and their checklists are generated from the live registry.
// Study-only workspaces can still run this entry point with plain Node.
if (await exists(path.join(content, 'published', 'art', 'local-albums-v2.jsonl'))) {
  if (args.includes('--legacy-studies')) throw Error('Legacy portrait studies are retired from local album generation')
  process.argv = [process.execPath,process.argv[1],...(check ? ['--check'] : ['--generate']),...named]
  await import('../tools/album-gallery.mjs')
  process.exit(0)
}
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
  if (check && canonicalWorkspace(authoring)) {
    const problems = rosterProblems(dir, enemyUnits(enemiesRoot(authoring, universe)))
    console.log(`${universe}: ${problems.length ? problems.length + ' characters or folders break the one roster' : 'one roster, five boards'}`)
    for (const problem of problems.slice(0, 20)) console.log('  ' + problem)
    differs += problems.length
  }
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
