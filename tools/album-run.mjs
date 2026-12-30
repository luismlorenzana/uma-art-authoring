import { realpathSync, lstatSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

/** The one configured content mount is intentional. Subfolders must be ordinary directories. */
export function runDirectory() {
  const input=process.argv[2]
  if (!input || /private|owner-only|personal-studio|\.\./i.test(input)) throw Error('Invalid technical directory')
  const parent=resolve('content/album-migration')
  const run=resolve(input)
  if (dirname(run)!==parent || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(basename(run))) throw Error('Use an ignored migration directory')
  for (const location of [parent,run]) {
    const stat=lstatSync(location)
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('Invalid migration root')
  }
  if (realpathSync(run)!==join(realpathSync('content'),'album-migration',basename(run))) throw Error('Redirected technical directory')
  return run
}
