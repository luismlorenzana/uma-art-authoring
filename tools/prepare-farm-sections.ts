import { authoring } from '../paths.mjs'
import { approvedFarmTranslationBase, prepareFarmSections } from '../src/farm-sections.js'
import { entries, universes } from '../src/gallery-data.js'

const args = process.argv.slice(2)
if (args.includes('--baseline')) {
  if (args[0] !== '--baseline' || args.length !== 2) {
    throw new Error('Usage: pnpm farm:sections --baseline <actor-id>')
  }
  const farm = universes.find(universe => universe.slug === 'farm-life')!
  const entry = entries({ work: authoring, art: '', enemy: '' }, farm, 'characters').find(entry => (entry.identity ?? entry.id) === args[1])
  if (!entry) throw new Error('No actor with that ID in the Farm’s albums.')
  const baseline = approvedFarmTranslationBase(entry.folder, args[1]!)
  console.log(JSON.stringify({ actorId: args[1], status: baseline ? 'approved' : 'awaiting-approval', baseline }))
} else {
  if (args.some(arg => arg !== '--dry-run' && arg !== '--check')) {
    throw new Error('Usage: pnpm farm:sections [--dry-run|--check]')
  }
  console.log(JSON.stringify(prepareFarmSections({ work: authoring, dryRun: args.includes('--dry-run'), check: args.includes('--check') })))
}
