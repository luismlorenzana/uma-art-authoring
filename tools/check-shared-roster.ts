import { join } from 'node:path'
import { authoring, platformContent } from '../paths.mjs'
import { actorAlbumFolder, canonicalAlbumIndexPath, isOfficialTier } from '../src/ranker-album-data.js'
import { franchiseTierBoards } from '../src/franchise-tiers.js'
import { jsonFile, list, normalSourceFile, row } from '../src/private-art.js'
import { rosterPath, universeFolders } from '../src/workspace-layout.mjs'
import { readFileSync } from 'node:fs'

const plan = row(jsonFile(join(platformContent, 'authoring/ranker/plan.json')))
const revision = row(plan.rankerCanon).revision
const boards = franchiseTierBoards(plan).boards
const bySlot = new Map(boards.flatMap(board => board.tiers.flatMap(tier =>
  tier.picks.map(actor => [board.id + '/' + tier.tier + '/' + actor.spot, actor.identity] as const))))
if (boards.length !== 5 || boards.flatMap(b => b.tiers.filter(t => isOfficialTier(t.tier)).flatMap(t => t.picks)).length !== 200) {
  throw new Error('Use a Ranker export with the complete official roster.')
}
for (const world of Object.values(universeFolders)) {
  const root = rosterPath(authoring, world)
  const index = row(jsonFile(normalSourceFile(root, canonicalAlbumIndexPath(root))))
  if (index.actorLayout !== 'stable-id' || index.franchiseRevision !== revision) throw new Error(world + ' needs a roster sync.')
  const seen = new Set<string>(), identities = new Set<string>()
  for (const [scope, field, checklist] of [
    ['official', 'officialBoards', 'official-checklist.md'], ['dlc', 'dlcBoards', 'dlc-checklist.md'],
  ] as const) {
    const queue = readFileSync(normalSourceFile(root, join(root, 'ranker', checklist)), 'utf8')
    const links = [...queue.matchAll(/^- \[ \] ([^·]+) · (\d+) · .*\/character-art\/[^/]+\/([a-z0-9-]+)\/([a-z0-9-]+)\)/gm)]
    const listed = new Map(links.map(match => [match[3] + '/' + match[4], { label: match[1]!.trim(), spot: Number(match[2]) }]))
    if (links.length !== listed.size) throw new Error(world + ' has a duplicate checklist assignment.')
    let count = 0
    for (const raw of list(index[field])) {
      const board = row(raw)
      for (const member of list(board.members).map(row)) {
        const slot = String(board.id) + '/' + String(member.tier) + '/' + String(member.spot)
        if (typeof member.identity !== 'string' || bySlot.get(slot) !== member.identity ||
            seen.has(slot) || identities.has(member.identity) || member.folder !== actorAlbumFolder(member.identity) ||
            isOfficialTier(String(member.tier)) !== (scope === 'official')) throw new Error(world + ' has an invalid ' + scope + ' placement.')
        const card = row(jsonFile(normalSourceFile(root, join(root, member.folder, 'character.json'))))
        const placement = row(card.rankerPlacement)
        const assignment = listed.get(String(board.id) + '/' + member.identity)
        if (card.id !== member.identity || placement.scope !== scope || placement.board !== board.id ||
            placement.band !== member.tier || placement.spot !== member.spot || placement.revision !== revision ||
            assignment?.spot !== member.spot || assignment.label !== placement.label) throw new Error(world + ' has a stale actor record or checklist.')
        seen.add(slot)
        identities.add(member.identity)
        count++
      }
    }
    if (count !== listed.size || (scope === 'official' && count !== 200)) throw new Error(world + ' has an incomplete checklist.')
    console.log(world + ' ' + scope + ' ' + count)
  }
  if (seen.size !== bySlot.size) throw new Error(world + ' is missing DLC placements.')
}
