import { authoring } from '../paths.mjs'
import { artRoles } from '../src/art-layout.js'
import { approvedFarmTranslationBase, prepareFarmSections } from '../src/farm-sections.js'
import { entries, universes } from '../src/gallery-data.js'

const args = process.argv.slice(2)
if (args.includes('--baseline')) {
  const role = artRoles.find(role => role.slug === args[1] && role.type !== 'characters')
  if (args[0] !== '--baseline' || args.length !== 3 || !role) {
    throw new Error('Usage: pnpm farm:sections --baseline <human|elf|devil|angel> <actor-id>')
  }
  const farm = universes.find(universe => universe.slug === 'farm-life')!
  const entry = entries({ work: authoring, art: '', enemy: '' }, farm, role.type).find(entry => entry.id === args[2])
  if (!entry) throw new Error('No actor with that ID in the selected Farm album.')
  const baseline = approvedFarmTranslationBase(entry.folder, entry.id)
  console.log(JSON.stringify({ actorId: entry.id, role: role.slug, status: baseline ? 'approved' : 'awaiting-approval', baseline }))
} else {
  if (args.some(arg => arg !== '--dry-run' && arg !== '--check')) {
    throw new Error('Usage: pnpm farm:sections [--dry-run|--check]')
  }
  console.log(JSON.stringify(prepareFarmSections({ work: authoring, dryRun: args.includes('--dry-run'), check: args.includes('--check') })))
}
