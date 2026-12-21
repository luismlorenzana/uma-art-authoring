import { authoring } from '../paths.mjs'
import { prepareQuestAlbums } from '../src/quest-albums.js'

try {
  const args = process.argv.slice(2)
  const named = args.indexOf('--dlc')
  const band = named < 0 ? undefined : args[named + 1]
  if (named >= 0 && (!band || !/^[1-4]$/.test(band) || args.includes('--dlc-1'))) throw new Error('Choose DLC 1–4 with --dlc.')
  console.log(JSON.stringify(prepareQuestAlbums({ work: authoring, dryRun: args.includes('--dry-run'),
    check: args.includes('--check'), dlc: band ? Number(band) : undefined, dlc1: args.includes('--dlc-1') })))
} catch (error) {
  console.error(error instanceof Error && !('code' in error) ? error.message : 'Quest album preparation stopped; existing work was preserved.')
  process.exitCode = 1
}
