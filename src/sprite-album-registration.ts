import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { readCompleteSpriteBundle } from './complete-combat-sprites.js'

interface ApprovalRecipe {
  schemaVersion: 1
  reviewed: { directory: string; bundleSha256: string; placementsSha256: string; receipt?: { file: string; sha256: string } }
  album: { directory: string; character: string; version: string }
  owner: { statement: string; date: string; timeZone: string }
  bindings?: Record<string, unknown> & { role?: string; form?: string; equipment?: string }
}
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
const json = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n')
const pin = /^[a-f0-9]{64}$/
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

/** Register an explicit owner verdict on pinned complete exports, never a still-image gallery. */
export function approveCompleteSpriteAlbum(recipe: ApprovalRecipe, recipeDirectory: string, options: { dryRun?: boolean } = {}) {
  if (recipe?.schemaVersion !== 1 || !recipe.reviewed || !recipe.album || !recipe.owner ||
      !pin.test(recipe.reviewed.bundleSha256) || !pin.test(recipe.reviewed.placementsSha256) ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(recipe.album.character) || !/^v\d{3,6}$/.test(recipe.album.version) ||
      typeof recipe.owner.statement !== 'string' || !recipe.owner.statement.trim() || recipe.owner.statement.length > 4000 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(recipe.owner.date) || typeof recipe.owner.timeZone !== 'string' || !recipe.owner.timeZone.trim() ||
      typeof recipe.reviewed.directory !== 'string' || typeof recipe.album.directory !== 'string') throw new Error('Invalid sprite album approval recipe')
  const source = resolve(recipeDirectory, recipe.reviewed.directory), category = resolve(recipeDirectory, recipe.album.directory)
  const destination = join(category, recipe.album.version)
  if (dirname(destination) !== category || existsSync(destination)) throw new Error('Choose a fresh sprite album version')
  const checked = (file: string, sha: string) => {
    const bytes = readFileSync(file)
    if (digest(bytes) !== sha) throw new Error('Reviewed export hash changed: ' + file)
    return bytes
  }
  checked(join(source, 'bundle.json'), recipe.reviewed.bundleSha256)
  const placementBytes = checked(join(source, 'asset-placements.json'), recipe.reviewed.placementsSha256)
  if (recipe.reviewed.receipt) {
    if (!pin.test(recipe.reviewed.receipt.sha256) || !/^[a-z0-9-]+\.json$/.test(recipe.reviewed.receipt.file)) throw new Error('Invalid reviewed receipt pin')
    checked(join(source, recipe.reviewed.receipt.file), recipe.reviewed.receipt.sha256)
  }
  const reviewed = readCompleteSpriteBundle(source)
  if (reviewed.character !== recipe.album.character) throw new Error('Reviewed bundle belongs to a different character')
  const files = new Map<string, Buffer>()
  const copy = (file: string, sha: string, width: number, height: number) => {
    const bytes = checked(join(source, file), sha)
    if (bytes.length < 24 || !bytes.subarray(0, 8).equals(pngSignature) || bytes.toString('ascii', 12, 16) !== 'IHDR' ||
        bytes.readUInt32BE(16) !== width || bytes.readUInt32BE(20) !== height) throw new Error('Reviewed PNG dimensions changed: ' + file)
    if (files.has(file) && digest(files.get(file)!) !== sha) throw new Error('Conflicting sprite file pins')
    files.set(file, bytes)
  }
  for (const page of Object.values(reviewed.pages)) copy(page.file, page.sha256, page.width, page.height)
  for (const set of reviewed.sets) for (const frames of Object.values(set.frames)) for (const frame of Object.values(frames)) copy(frame.file, frame.sha256, ...reviewed.cell)
  const sourceApproval = { schemaVersion: 1, kind: 'owner-approval', status: 'approved', character: reviewed.character,
    date: recipe.owner.date, timeZone: recipe.owner.timeZone, ownerStatement: recipe.owner.statement,
    scope: 'Reviewed complete sprite art and animations for the local character album', reviewedFolder: source,
    reviewedVersion: reviewed.version, albumVersion: recipe.album.version, reviewed: recipe.reviewed,
    bindings: recipe.bindings ?? {}, exactCelsAtlasesAndTimingsPreserved: true, publicationPerformed: false }
  const sourceApprovalBytes = json(sourceApproval), sourceApprovalSha256 = digest(sourceApprovalBytes)
  const bundle = { ...reviewed, version: recipe.album.version, status: 'approved' as const,
    sources: [...reviewed.sources, { label: 'Owner approval of reviewed complete sprite exports', sha256: sourceApprovalSha256 }] }
  const placements = { ...JSON.parse(placementBytes.toString('utf8').replace(/^\uFEFF/, '')), character: reviewed.character,
    version: recipe.album.version, status: 'approved' }
  const bundleBytes = json(bundle), approvedPlacementBytes = json(placements)
  files.set('bundle.json', bundleBytes); files.set('asset-placements.json', approvedPlacementBytes)
  files.set('source-approval.json', sourceApprovalBytes)
  const hashes = { 'bundle.json': digest(bundleBytes), 'asset-placements.json': digest(approvedPlacementBytes),
    ...Object.fromEntries(Object.values(bundle.pages).map(page => [page.file, page.sha256])) }
  files.set('approval.json', json({ schemaVersion: 1, status: 'approved', scope: 'complete-sprite-art-and-album',
    character: bundle.character, version: bundle.version, date: recipe.owner.date, timeZone: recipe.owner.timeZone,
    ownerStatement: recipe.owner.statement, sourceApprovalReceiptSHA256: sourceApprovalSha256, hashes }))
  files.set('manifest.json', json({ schemaVersion: 1, unitId: bundle.character, section: 'combat-sprites', version: bundle.version,
    review: { status: 'approved' }, completeSpriteBundle: 'bundle.json', fullBodyAssets: [] }))
  files.set('review-bindings.json', json({ ...recipe.bindings, schemaVersion: 1, status: 'approved', albumKey: bundle.character, version: bundle.version,
    loadouts: bundle.sets.map(set => ({ id: set.id, label: set.label, clips: Object.keys(set.clips) })), published: false }))
  const count = { loadouts: bundle.sets.length, cels: bundle.sets.reduce((n, set) => n + Object.values(set.frames).reduce((m, frames) => m + Object.keys(frames).length, 0), 0), atlasPages: Object.keys(bundle.pages).length }
  files.set('provenance.json', json({ schemaVersion: 1, sourceFolder: source, reviewed: recipe.reviewed, sourceApprovalSha256,
    exactCelsAtlasesAndTimingsPreserved: true, counts: count, published: false }))
  files.set('SHA256.json', json({ schemaVersion: 1, algorithm: 'SHA-256', status: 'approved', files: [...files].map(([path, bytes]) => ({ path, sha256: digest(bytes), bytes: bytes.length })).sort((a, b) => a.path.localeCompare(b.path)) }))
  const result = { character: bundle.character, version: bundle.version, folder: destination, sourceApprovalSha256, hashes, counts: count,
    activeBundle: join(category, 'active-bundle.json'), published: false }
  if (options.dryRun) return { ...result, dryRun: true }
  // Both resolved targets are checked before moving the newly built directory into this named category.
  const staging = join(category, '.sprite-approval-' + randomUUID())
  if (dirname(staging) !== category || dirname(destination) !== category) throw new Error('Album staging escaped its category')
  mkdirSync(staging, { recursive: true })
  for (const [file, bytes] of files) { mkdirSync(dirname(join(staging, file)), { recursive: true }); writeFileSync(join(staging, file), bytes, { flag: 'wx' }) }
  const verified = readCompleteSpriteBundle(staging)
  if (JSON.stringify(verified.sets) !== JSON.stringify(reviewed.sets)) throw new Error('Album packaging changed frames or timing')
  renameSync(staging, destination)
  const temp = join(category, '.active-bundle-' + randomUUID() + '.json')
  writeFileSync(temp, json({ schemaVersion: 1, version: bundle.version }), { flag: 'wx' })
  renameSync(temp, result.activeBundle)
  return result
}
