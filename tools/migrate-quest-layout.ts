import { existsSync } from 'node:fs'
import { canonicalAlbumIndexPath } from '../src/ranker-album-data.js'
import { rosterRoot } from '../src/workspace-layout.mjs'
import { content } from '../paths.mjs'
import { migrateQuestLayout } from '../src/quest-layout.js'

const args = process.argv.slice(2).filter(arg => arg !== '--')
if (args.length > 1 || args.some(arg => arg !== '--dry-run' && arg !== '--apply')) {
  throw new Error('Use pnpm quest:layout --dry-run or pnpm quest:layout --apply.')
}
if (existsSync(canonicalAlbumIndexPath(rosterRoot(content, 'high-fantasy')))) {
  console.log('Quest already uses the shared stable actor layout. Run pnpm roster:check.')
  process.exit()
}
console.log(JSON.stringify(migrateQuestLayout(content, { apply: args.includes('--apply') }), null, 2))
