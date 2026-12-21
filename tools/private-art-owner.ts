// Owner-operated on the Mac only. AI agents may run synthetic tests, never this command on owner data.
import type { AddressInfo } from 'node:net'
import { fileURLToPath } from 'node:url'
import { createFarmPrivateAlbum } from '../src/farm-private-album.js'
import { privateArtFailure } from '../src/private-art-cli.js'
import { fail } from '../src/private-art.js'
import { prepareOwnerPackage } from '../src/private-art-owner.js'

try {
  const args = process.argv.slice(2)
  const value = (name: string) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith('--') ? args[i + 1]! : fail('MISSING_OWNER_OPTION') }
  if (process.platform !== 'darwin' || !args.includes('--owner-run')) fail('OWNER_MAC_ONLY')
  const repoRoot = fileURLToPath(new URL('..', import.meta.url))
  if (args.includes('--album')) {
    const server = createFarmPrivateAlbum({ seed: value('--seed'), ownerRoot: value('--owner-root'), repoRoot })
    server.on('error', () => { console.error('Private album could not start.'); process.exitCode = 1 })
    server.listen(0, '127.0.0.1', () => {
      console.log('Open the owner-only album at http://127.0.0.1:' + (server.address() as AddressInfo).port)
    })
  } else {
    const result = prepareOwnerPackage({ planFile: value('--plan'), sourceRoot: value('--source-root'), ownerRoot: value('--owner-root'), approvalsFile: value('--approvals'), outbox: value('--out'), repoRoot })
    console.log(JSON.stringify(result))
  }
} catch (error) { console.error(privateArtFailure(error)); process.exitCode = 1 }
