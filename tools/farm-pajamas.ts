import { content } from '../paths.mjs'
import { verifyFarmPajamaStyle } from '../src/farm-pajama-style.js'
import { installApprovedFarmPajamas } from '../src/farm-pajama-albums.js'

const args = process.argv.slice(2)
if (args.length === 1 && args[0] === '--check') {
  console.log(JSON.stringify(await verifyFarmPajamaStyle(content), null, 2))
} else if (args[0] === '--install-approved' && (args.length === 1 || args.length === 2 && args[1] === '--apply')) {
  console.log(JSON.stringify(installApprovedFarmPajamas(content, { dryRun: args.length === 1 }), null, 2))
} else {
  console.log('pnpm farm:pajamas --check\npnpm farm:pajamas --install-approved [--apply]')
  if (args.length && !(args.length === 1 && args[0] === '--help')) process.exitCode = 1
}
