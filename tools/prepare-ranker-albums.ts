import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { authoring, content, platform, platformContent } from '../paths.mjs'
import { jsonFile, row } from '../src/private-art.js'
import { installedRankerIndex, isRankerUniverse, prepareRankerAlbums } from '../src/ranker-albums.js'
import { universeId, validateRankerTaxonomy, rosterPath } from '../src/workspace-layout.mjs'

export function runRankerAlbums(defaultUniverse?: 'farm-life' | 'high-fantasy', preserveRanks = false, args = process.argv.slice(2)) {
  const { values } = parseArgs({ args, options: {
    plan: { type: 'string' }, master: { type: 'string', multiple: true }, ranker: { type: 'string' },
    universe: { type: 'string' }, 'references-only': { type: 'boolean' }, 'sync-bases': { type: 'boolean' },
    'dry-run': { type: 'boolean' }, check: { type: 'boolean' },
  } })
  const universe = values.universe ? universeId(values.universe) : defaultUniverse
  if (values.universe && !universe || universe && !isRankerUniverse(universe)) throw new Error('Choose uma-farm, uma-cyberpunk or uma-quest.')
  if (defaultUniverse && universe !== defaultUniverse) throw new Error('Use ranker:albums for a different universe.')
  const worlds = universe ? [universe] : ['farm-life', 'cyberpunk', 'high-fantasy']
  if (worlds.some(world => {
    const installed = installedRankerIndex(rosterPath(authoring, world))
    return installed && 'canonRosterRevision' in installed
  })) {
    throw new Error('This roster uses canon soul albums. Use the installed Character Art groups and approved base references.')
  }
  const ranker = resolve(values.ranker ?? join(platform, '../uma-ranker/content/authoring/ranker'))
  const plan = jsonFile(resolve(values.plan ?? join(ranker, 'plan.json')))
  validateRankerTaxonomy(plan)
  const version = row(plan).release
  const master = values.master ?? [
    ...(typeof version === 'string' && /^[a-f0-9]{12}$/.test(version) ? [
      join(content, 'reference-cache/master-releases', version), join(ranker, 'master-releases', version),
    ] : []),
    join(platformContent, 'release'),
  ]
  const referencesOnly = Boolean(values['references-only'] || values['sync-bases'] ||
    (preserveRanks && universe && installedRankerIndex(rosterPath(authoring, universe))))
  const result = prepareRankerAlbums({
    work: authoring, plan, master: master.map(path => resolve(path)), ranker, universe, referencesOnly,
    dryRun: values['dry-run'], check: values.check,
  })
  console.log(JSON.stringify(result, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) runRankerAlbums()
