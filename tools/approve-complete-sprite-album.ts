import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { approveCompleteSpriteAlbum } from '../src/sprite-album-registration.js'

try {
  const args = process.argv.slice(2), dryRun = args.includes('--dry-run'), files = args.filter(arg => arg !== '--dry-run')
  if (files.length !== 1) throw new Error('Usage: node --import tsx tools/approve-complete-sprite-album.ts <private approval recipe.json> [--dry-run]')
  const file = resolve(files[0]!)
  const result = approveCompleteSpriteAlbum(JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')), dirname(file), { dryRun })
  console.log(JSON.stringify(result, null, 2))
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
