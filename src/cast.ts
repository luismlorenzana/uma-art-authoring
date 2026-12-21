// Cyberpunk uses the current Ranker character albums. Keep the original cast importer for older universes.
import { runRankerAlbums } from '../tools/prepare-ranker-albums.js'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { prepareCast, rankerDir } from './enemy-cast.js'
import { authoring, isUniverse } from './lib.js'
import { writeEnemyRoster } from './gallery-data.js'
import { roleCastFolder, universeId, rosterPath } from './workspace-layout.mjs'

const args = process.argv.slice(2).filter((a) => a !== '--')
const dryRun = args.includes('--dry-run')
const indexOnly = args.includes('--index-only')
const input = args.find(a => !a.startsWith('--'))
const universe = input ? universeId(input) ?? input : undefined
if (!universe || !isUniverse(universe)) throw new Error('Name the universe to index: pnpm cast cyberpunk [--dry-run]')
if (indexOnly && universe !== 'cyberpunk') throw new Error('--index-only is available for Cyberpunk.')

function updateGalleryRosters() {
  const root = rosterPath(authoring, 'cyberpunk')
  const canonical = join(root, 'ranker', 'character-index.json')
  if (existsSync(canonical)) {
    const index = JSON.parse(readFileSync(canonical, 'utf8'))
    const people = index.officialBoards.flatMap((board: { members: unknown[] }) => board.members)
    if (people.length !== 200) throw new Error('The official Cyberpunk roster needs 200 actors.')
    console.log('Cyberpunk uses the shared 200-actor official Ranker index.')
    return
  }
  const guests = roleCastFolder('cyberpunk')
  for (const folder of [guests, guests + '/lieutenants']) {
    const count = writeEnemyRoster(rosterPath(authoring, 'cyberpunk', folder, 'cast'), dryRun)
    console.log(`  ${folder}: ${count} entries ${dryRun ? 'to index' : 'indexed'} for the gallery.`)
  }
}

if (indexOnly) {
  updateGalleryRosters()
  process.exit()
}

if (universe === 'cyberpunk') {
  runRankerAlbums(undefined, false, ['--universe', universe, ...(dryRun ? ['--dry-run'] : [])])
  if (!dryRun) updateGalleryRosters()
  process.exit()
}

console.log(`${dryRun ? 'Would prepare' : 'Preparing'} ${universe}'s cast folders from the Ranker in ${rankerDir}`)
let problems = 0
for (const r of prepareCast(rosterPath(authoring, universe), universe, { dryRun })) {
  console.log(`  ${r.app}: ${r.characters} characters; ${r.created.length} ${dryRun ? 'to create' : 'created'}, ${r.moved.length} ${dryRun ? 'to move' : 'moved'}, ${r.references.length} references ${dryRun ? 'to refresh' : 'refreshed'}, ${r.unchanged} unchanged`)
  for (const m of r.moved) console.log(`    moved ${m}`)
  for (const f of r.references) console.log(`    refreshed ${f}`)
  for (const l of r.leftover) console.log(`    leftover ${l}`)
  for (const m of r.missing) console.log(`    MISSING ${m}`)
  problems += r.missing.length
}
if (problems) process.exitCode = 1
