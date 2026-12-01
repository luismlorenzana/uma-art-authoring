import assert from 'node:assert/strict'
import {
  copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync,
  rmdirSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { authoring } from '../paths.mjs'
import { BOSS_LAYOUT } from '../src/bosses-layout.mjs'

const migrationDir = '.bosses-migration-v1'
const legacy = 'casual'
const offDuty = 'off-duty'
const categoryKeys = ['combat-sprites']
const slug = /^[a-z0-9][a-z0-9-]*$/
const info = (file) => lstatSync(file, { throwIfNoEntry: false })
const read = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
const json = (file, data, flag = 'w') => writeFileSync(file, JSON.stringify(data, null, 2) + '\n', { flag })
const slash = (path) => path.split(sep).join('/')

function inside(root, file) {
  const rel = relative(root, file)
  assert(rel && !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep), 'Path leaves the private authoring root: ' + file)
  return file
}

function regular(root, file, kind) {
  inside(root, file)
  const stat = info(file)
  assert(stat && (kind === 'directory' ? stat.isDirectory() : stat.isFile()), 'Expected an ordinary ' + kind + ': ' + file)
  assert.equal(realpathSync(file), file, 'Unexpected filesystem alias: ' + file)
  return file
}

function cast(root, parent) {
  const records = new Map()
  for (const tier of readdirSync(parent, { withFileTypes: true }).filter(f => f.isDirectory() && /^tier-\d+$/.test(f.name))) {
    const tierDir = join(parent, tier.name)
    for (const group of readdirSync(tierDir, { withFileTypes: true }).filter(f => f.isDirectory() && slug.test(f.name))) {
      const groupDir = join(tierDir, group.name)
      for (const member of readdirSync(groupDir, { withFileTypes: true }).filter(f => f.isDirectory() && slug.test(f.name))) {
        const folder = join(groupDir, member.name)
        const record = read(regular(root, join(folder, 'character.json'), 'file'))
        assert(slug.test(record.id) && !records.has(record.id), 'Missing or duplicate boss identity: ' + folder)
        records.set(record.id, { folder, record })
      }
    }
  }
  return records
}

function rowIndex(manifest) {
  assert(Array.isArray(manifest.assets), 'Expected active assets in the manifest.')
  const index = new Map()
  for (const asset of manifest.assets) {
    assert(slug.test(asset.id) && !index.has(asset.id), 'Missing or duplicate asset ID: ' + asset.id)
    index.set(asset.id, asset)
  }
  return index
}

function offDutyAsset(asset) {
  assert(typeof asset.image === 'string' && asset.image.split('/').every(part => part && !part.startsWith('.') && !/[:\\]/.test(part)), 'Invalid off-duty asset path.')
  return { ...asset, kind: 'casual', image: offDuty + '/' + asset.image }
}

function mergeApproved(combat, casual, moveWardrobeAsset) {
  const left = rowIndex(combat), right = rowIndex(casual)
  for (const [id, a] of right) {
    const b = left.get(id)
    if (!b) continue
    assert(a.look === 'combat-station' && b.look === a.look && a.unitId === b.unitId && a.sha256 === b.sha256 &&
      a.width === b.width && a.height === b.height, 'Conflicting shared boss asset: ' + id)
    assert.deepEqual(a.approval, b.approval, 'Conflicting shared boss approval: ' + id)
  }
  const shared = [...left.keys()].filter(id => right.has(id)).length
  const assets = [...left].map(([id, asset]) => ({ ...asset, kind: right.has(id) ? 'base' : 'combat' }))
  for (const [id, asset] of right) if (!left.has(id)) assets.push(moveWardrobeAsset(asset))
  return {
    manifest: {
      ...combat, assets,
      previousAssets: [...(combat.previousAssets ?? []), ...(casual.previousAssets ?? []).map(moveWardrobeAsset)],
      offDutyHistory: 'off-duty/manifest.json',
    },
    shared,
  }
}

function plan(root, enemies) {
  const old = join(enemies, legacy), archive = join(enemies, offDuty)
  const core = cast(root, join(enemies, 'cast')), incoming = cast(root, join(old, 'cast'))
  assert(core.size && core.size === incoming.size && [...core.keys()].every(id => incoming.has(id)), 'The two cast rosters differ by unit ID.')
  const moves = [], writes = [], folders = []
  const move = (from, to, allowLocked = false) => {
    regular(root, from, 'directory')
    assert(!info(inside(root, to)), 'Migration destination already exists: ' + to)
    moves.push({ from, to, allowLocked })
  }
  const replace = (file, data) => writes.push({ file: regular(root, file, 'file'), data })
  const splashStudies = join(root, 'splash-art', 'cyberpunk')
  const historicalStudies = join(splashStudies, 'boss-allies'), canonicalStudies = join(splashStudies, 'bosses')
  if (info(historicalStudies)) {
    regular(root, historicalStudies, 'directory')
    assert(!info(inside(root, canonicalStudies)), 'Migration destination already exists: ' + canonicalStudies)
    folders.push(canonicalStudies)
    // Move studies independently so Windows can keep an open handle to the old index folder.
    for (const entry of readdirSync(historicalStudies, { withFileTypes: true })) {
      assert(entry.isDirectory(), 'Expected a study directory: ' + entry.name)
      move(join(historicalStudies, entry.name), join(canonicalStudies, entry.name), true)
    }
  }
  for (const [id, { folder, record }] of incoming) {
    const canonical = core.get(id)
    assert.equal(record.uma?.id, canonical.record.uma?.id, 'Conflicting crew pairing: ' + id)
    move(folder, join(canonical.folder, offDuty))
  }
  const approved = join(enemies, 'approved'), oldApproved = join(old, 'approved')
  const left = read(join(approved, 'manifest.json')), right = read(join(oldApproved, 'manifest.json'))
  const merged = mergeApproved(left, right, asset => {
    const row = offDutyAsset(asset)
    const from = incoming.get(asset.unitId)?.folder, to = core.get(asset.unitId)?.folder
    if (!from || !to || typeof asset.source !== 'string') return row
    const prefix = slash(relative(oldApproved, from)) + '/'
    const study = asset.source.startsWith(prefix) ? asset.source.slice(prefix.length) : ''
    if (/^v\d+\/manifest\.json$/.test(study)) row.source = slash(relative(approved, join(to, offDuty, study)))
    return row
  })
  for (const [base, manifest] of [[approved, left], [oldApproved, right]]) {
    for (const asset of manifest.assets) {
      assert(core.has(asset.unitId), 'Approval has an unknown boss identity: ' + asset.id)
      regular(root, join(base, asset.image), 'file')
    }
  }
  move(oldApproved, join(approved, offDuty))
  replace(join(approved, 'manifest.json'), merged.manifest)
  const combatWords = read(join(approved, 'album.json')), casualWords = read(join(oldApproved, 'album.json'))
  replace(join(approved, 'album.json'), {
    ...combatWords, title: 'Cyberpunk Bosses · Approved Art', noun: 'boss look',
    factions: { ...combatWords.factions, ...Object.fromEntries(Object.entries(casualWords.factions ?? {}).filter(([id]) => !(id in (combatWords.factions ?? {})))) },
    looks: { ...casualWords.looks, ...combatWords.looks },
    header: '<h1>Cyberpunk Bosses</h1><p>{looks} across {factionCount}.</p><a href="../cast/review.html">Boss cast</a>',
    footer: '',
  })
  const castWords = join(enemies, 'cast', 'album.json')
  replace(castWords, {
    ...read(castWords), title: 'Cyberpunk Bosses · Cast', approvedOnly: true,
    header: '<h1>Cyberpunk Bosses</h1><p>{characters} across {umas}.</p><a href="../approved/review.html">Approved art</a>',
    footer: '',
  })
  const oldFlags = join(oldApproved, 'publication.json'), flags = join(approved, 'publication.json')
  if (info(oldFlags) && info(flags)) {
    const combat = read(flags), casual = read(oldFlags)
    const owned = new Set(combat.looks.map(({ id }) => id))
    const looks = [...combat.looks, ...casual.looks.filter(row => !owned.has(row.id)).map(row => ({
      ...row, image: row.image ? offDuty + '/' + row.image : row.image,
    }))]
    const counts = { published: 0, changed: 0, unpublished: 0, refused: 0 }
    for (const look of looks) counts[look.state]++
    const record = { ...combat, looks, counts, withdrawable: [...new Set([...combat.withdrawable, ...casual.withdrawable])] }
    replace(flags, record)
    const script = join(approved, 'publication.js')
    if (info(script)) {
      const template = readFileSync(script, 'utf8')
      const start = template.indexOf('record: {')
      const prefix = start + 'record: '.length
      const suffix = template.lastIndexOf('} });')
      assert(start >= 0 && suffix > prefix, 'Unexpected publication script format.')
      replace(script, template.slice(0, prefix) + JSON.stringify(record, null, 2) + template.slice(suffix + 1))
    }
  }
  const splash = join(old, 'splash-art')
  const splashManifest = read(join(splash, 'manifest.json'))
  rowIndex(splashManifest)
  for (const asset of splashManifest.assets) {
    assert(core.has(asset.unitId), 'Splash has an unknown boss identity: ' + asset.id)
    regular(root, join(splash, asset.image), 'file')
  }
  move(splash, join(enemies, 'splash-art'))
  for (const key of categoryKeys) {
    const original = join(old, 'categories', key), destination = join(enemies, 'categories', key)
    const sourceManifest = read(join(original, 'approved', 'manifest.json'))
    const target = join(destination, 'approved', 'manifest.json'), targetManifest = read(target)
    const from = rowIndex(sourceManifest), to = rowIndex(targetManifest)
    assert([...from.keys()].every(id => !to.has(id)), 'Conflicting category approval ID in ' + key)
    for (const asset of sourceManifest.assets) regular(root, join(original, 'approved', asset.image), 'file')
    for (const { name } of readdirSync(join(original, 'characters'), { withFileTypes: true }).filter(entry => entry.isDirectory())) {
      assert(core.has(name), 'Category has an unknown boss identity: ' + name)
      move(join(original, 'characters', name), join(destination, 'characters', name, offDuty))
    }
    move(join(original, 'approved'), join(destination, 'approved', offDuty))
    replace(target, {
      ...targetManifest, album: 'bosses', assets: [...targetManifest.assets, ...sourceManifest.assets.map(offDutyAsset)],
      previousAssets: [...(targetManifest.previousAssets ?? []), ...(sourceManifest.previousAssets ?? []).map(offDutyAsset)],
    })
  }
  move(old, archive, true)
  return { moves, writes, folders, counts: { bosses: core.size, sharedPilotSuits: merged.shared, wardrobe: merged.manifest.assets.length,
    wardrobeHistory: merged.manifest.previousAssets.length, splashes: splashManifest.assets.length, directoryMoves: moves.length } }
}

function verifyAliases(root, enemies, moves) {
  const old = join(enemies, legacy), next = join(enemies, offDuty)
  for (const { from, to } of moves) {
    assert.equal(realpathSync(from), realpathSync(to), 'Broken compatibility path: ' + from)
    inside(root, realpathSync(to))
    if (from.startsWith(old + sep)) assert.equal(realpathSync(join(next, relative(old, from))), realpathSync(to))
  }
}

const junction = (target, file) => symlinkSync(target, file, process.platform === 'win32' ? 'junction' : 'dir')
const locked = (error) => process.platform === 'win32' && ['EPERM', 'EACCES', 'EBUSY'].includes(error.code)

function retryDeferred(root, deferred) {
  return deferred.filter(({ from: original, to: destination }) => {
    const from = inside(root, join(root, original)), to = inside(root, join(root, destination))
    if (info(from)?.isSymbolicLink() && realpathSync(from) === to) return false
    regular(root, from, 'directory')
    regular(root, dirname(to), 'directory')
    assert(info(to)?.isSymbolicLink() && realpathSync(to) === from, 'Expected a compatibility junction: ' + to)
    unlinkSync(to)
    try {
      renameSync(from, to)
    } catch (error) {
      junction(from, to)
      if (locked(error)) return true
      throw error
    }
    try {
      junction(to, from)
    } catch (error) {
      renameSync(to, from)
      junction(from, to)
      throw error
    }
    return false
  })
}

function refreshAuthoringLinks(root, enemies, receipt) {
  let changed = 0
  const update = (file, edit) => {
    if (!info(file)?.isFile()) return
    const actual = regular(root, realpathSync(file), 'file')
    const previous = readFileSync(actual, 'utf8'), next = edit(previous)
    if (next === previous) return
    const backup = inside(receipt, join(receipt, 'guides', relative(enemies, file)))
    mkdirSync(dirname(backup), { recursive: true })
    if (!info(backup)) copyFileSync(actual, backup)
    writeFileSync(actual, next)
    changed++
  }
  const intro = '## Current Bosses workspace'
  const note = [
    intro, '',
    'Use the [Bosses album](http://127.0.0.1:4323/gallery/cyberpunk/bosses) and the repository guide at',
    '`uma-art-authoring/docs/cyberpunk-bosses.md`. The active wardrobe manifest is `enemies/approved/manifest.json`.',
    'Save off-duty studies under the boss cast folder’s `off-duty/` subfolder. The records below document',
    'the earlier authoring runs and their approved selections.', '',
  ].join('\n')
  for (const directory of [enemies, join(enemies, offDuty)]) {
    for (const name of ['README.md', 'handoff.md']) {
      update(join(directory, name), (previous) => previous.includes(intro)
        ? previous : previous.replace(/^(#[^\r\n]+\r?\n)/, '$1\n' + note))
    }
  }
  const identityLink = /\[Identity and baseline\]\(\.\.\/\.\.\/\.\.\/\.\.\/(cast\/tier-\d+\/[a-z0-9-]+\/[a-z0-9-]+\/character\.json)\)/
  for (const key of categoryKeys) {
    const subjects = join(enemies, 'categories', key, 'characters')
    for (const entry of readdirSync(subjects, { withFileTypes: true }).filter(row => row.isDirectory())) {
      update(join(subjects, entry.name, offDuty, 'brief.md'), (previous) => previous.replace(identityLink, (match, path) =>
        info(join(enemies, path))?.isFile() ? '[Identity and baseline](http://127.0.0.1:4323/cyberpunk/enemies/' + path + ')' : match))
    }
  }
  return changed
}

export function migrateBosses(authoringDir, apply = false) {
  const universes = realpathSync(authoringDir)
  assert.equal(basename(universes), 'character-universes', 'Expected the private character-universes directory.')
  const root = dirname(universes), enemies = regular(root, join(universes, 'cyberpunk', 'enemies'), 'directory')
  const marker = join(enemies, BOSS_LAYOUT), receipt = join(enemies, migrationDir)
  if (info(marker)) {
    const complete = read(marker)
    const journal = read(join(receipt, 'plan.json'))
    const deferred = apply ? retryDeferred(root, complete.deferred ?? []) : complete.deferred ?? []
    if (apply && deferred.length !== (complete.deferred?.length ?? 0)) json(marker, { ...complete, deferred })
    verifyAliases(root, enemies, journal.moves.map(({ from, to }) => ({ from: join(root, from), to: join(root, to) })))
    return { status: 'already migrated', ...complete.counts, deferredMoves: deferred.length,
      ...(apply ? { authoringGuidesUpdated: refreshAuthoringLinks(root, enemies, receipt) } : {}) }
  }
  assert(!info(receipt), 'An earlier migration needs inspection at ' + receipt)
  const { moves, writes, folders, counts } = plan(root, enemies)
  if (!apply) return { status: 'ready', ...counts }

  console.log('Preflight passed. Saving original metadata and moving ' + moves.length + ' directories.')
  mkdirSync(receipt)
  const undo = []
  const deferred = []
  try {
    const journal = {
      counts, moves: moves.map(({ from, to }) => ({ from: slash(relative(root, from)), to: slash(relative(root, to)) })),
      directories: folders.map(folder => slash(relative(root, folder))),
      originals: writes.map(({ file }, index) => ({ file: slash(relative(root, file)), backup: index + '-' + basename(file) })),
    }
    json(join(receipt, 'plan.json'), journal, 'wx')
    for (const entry of journal.originals) copyFileSync(join(root, entry.file), join(receipt, entry.backup))
    for (const folder of folders) {
      regular(root, dirname(folder), 'directory')
      mkdirSync(folder)
      undo.push(() => rmdirSync(folder))
    }
    for (const { from, to, allowLocked } of moves) {
      regular(root, from, 'directory')
      assert(!info(to), 'Migration destination was created during preflight: ' + to)
      regular(root, dirname(to), 'directory')
      try {
        renameSync(from, to)
      } catch (error) {
        if (!allowLocked || !locked(error)) throw error
        junction(from, to)
        undo.push(() => unlinkSync(to))
        deferred.push({ from: slash(relative(root, from)), to: slash(relative(root, to)) })
        continue
      }
      undo.push(() => renameSync(to, from))
      junction(to, from)
      undo.push(() => unlinkSync(from))
    }
    verifyAliases(root, enemies, moves)
    for (const [index, { file, data }] of writes.entries()) {
      const backup = join(receipt, journal.originals[index].backup)
      assert(readFileSync(file).equals(readFileSync(backup)), 'Metadata changed during the migration: ' + file)
      undo.push(() => copyFileSync(backup, file))
      if (typeof data === 'string') writeFileSync(file, data)
      else json(file, data)
    }
    const layout = { schemaVersion: 1, migratedAt: new Date().toISOString(), counts, deferred }
    json(marker, layout, 'wx')
  } catch (error) {
    try {
      for (const revert of undo.reverse()) revert()
      for (const name of readdirSync(receipt)) unlinkSync(join(receipt, name))
      rmdirSync(receipt)
    } catch (rollback) {
      throw new AggregateError([error, rollback], 'Migration interrupted. Original metadata and the move plan are at ' + receipt)
    }
    throw error
  }
  return { status: 'migrated', ...counts, deferredMoves: deferred.length,
    authoringGuidesUpdated: refreshAuthoringLinks(root, enemies, receipt) }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2)
  assert(args.length === 0 || (args.length === 1 && args[0] === '--apply'), 'Usage: node tools/migrate-cyberpunk-bosses.mjs [--apply]')
  console.log(JSON.stringify(migrateBosses(authoring, args.includes('--apply')), null, 2))
}
