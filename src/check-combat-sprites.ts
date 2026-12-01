import { join, resolve } from 'node:path'
import { readSpriteBundle } from './combat-sprites.js'
import { readCompleteSpriteBundle } from './complete-combat-sprites.js'
import { readFileSync } from 'node:fs'

try {
  if (process.argv.length !== 3) throw new Error('Usage: node --import tsx src/check-combat-sprites.ts <version folder>')
  const folder = resolve(process.argv[2]!)
  const kind = JSON.parse(readFileSync(join(folder, 'bundle.json'), 'utf8').replace(/^\uFEFF/, '')).kind
  const bundle = kind === 'complete-character-animation-bundle' ? readCompleteSpriteBundle(folder) : readSpriteBundle(folder)
  const fits = (bundle.kind === 'complete-character-animation-bundle' ? bundle.sets : bundle.fittings).map(fitting => fitting.label).join(', ')
  console.log(`${bundle.version} · ${bundle.status} · ${Object.keys(bundle.pages).length} checked textures · ${fits}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
