import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { authoring, platformContent } from '../paths.mjs'
import { jsonFile } from '../src/private-art.js'
import { prepareRankerAlbums } from '../src/ranker-albums.js'

const { values } = parseArgs({ options: {
  plan: { type: 'string' },
  master: { type: 'string', multiple: true },
  ranker: { type: 'string' },
  'dry-run': { type: 'boolean' },
  check: { type: 'boolean' },
} })
const ranker = resolve(values.ranker ?? join(platformContent, 'authoring/ranker'))
const plan = resolve(values.plan ?? join(ranker, 'plan.json'))
const master = (values.master ?? [join(platformContent, 'release')]).map(path => resolve(path))
console.log(JSON.stringify(prepareRankerAlbums({
  work: authoring, plan: jsonFile(plan), master, ranker, dryRun: values['dry-run'], check: values.check,
}), null, 2))
