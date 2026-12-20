// `pnpm art:cast <universe> [--dry-run]`: prepares the enemy cast folders (P200) from the local Ranker's cast for that game:
// in each enemy authoring app (bosses, casual, lieutenants), one folder per cast character with her Ranker references and
// her record. Run `pnpm ranker:pull` first so the cast is the live one. Never deletes.
import { prepareCast, rankerDir } from './enemy-cast.js'
import { authoring, isUniverse } from './lib.js'
import { writeEnemyRoster } from './gallery-data.js'
import { universeId, rosterPath } from './workspace-layout.mjs'

const args = process.argv.slice(2).filter((a) => a !== '--')
const dryRun = args.includes('--dry-run')
const indexOnly = args.includes('--index-only')
const input = args.find(a => !a.startsWith('--'))
const universe = input ? universeId(input) ?? input : undefined
if (!universe || !isUniverse(universe)) throw new Error('Name the universe whose enemies are cast: pnpm art:cast cyberpunk [--dry-run]')
if (indexOnly && universe !== 'cyberpunk') throw new Error('--index-only is available for Cyberpunk.')

function updateGalleryRosters() {
  for (const folder of ['enemies', 'enemies/lieutenants']) {
    const count = writeEnemyRoster(rosterPath(authoring, 'cyberpunk', folder, 'cast'), dryRun)
    console.log(`  ${folder}: ${count} entries ${dryRun ? 'to index' : 'indexed'} for the gallery.`)
  }
}

if (indexOnly) {
  updateGalleryRosters()
  process.exit()
}

console.log(`${dryRun ? 'Would prepare' : 'Preparing'} ${universe}'s enemy cast folders from the Ranker in ${rankerDir}`)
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
if (!dryRun && universe === 'cyberpunk') updateGalleryRosters()
