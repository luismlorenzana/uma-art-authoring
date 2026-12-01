import { authoring } from '../paths.mjs'
import { prepareFarmHumans } from '../src/farm-humans.js'

console.log(JSON.stringify(prepareFarmHumans({
  work: authoring, dryRun: process.argv.includes('--dry-run'), check: process.argv.includes('--check'),
})))
