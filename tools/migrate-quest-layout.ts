import { content } from '../paths.mjs'
import { migrateQuestLayout } from '../src/quest-layout.js'

const args = process.argv.slice(2).filter(arg => arg !== '--')
if (args.length > 1 || args.some(arg => arg !== '--dry-run' && arg !== '--apply')) {
  throw new Error('Use pnpm quest:layout --dry-run or pnpm quest:layout --apply.')
}
console.log(JSON.stringify(migrateQuestLayout(content, { apply: args.includes('--apply') }), null, 2))
