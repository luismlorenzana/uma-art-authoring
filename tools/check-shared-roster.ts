import { join } from 'node:path'
import { authoring, platformContent } from '../paths.mjs'
import { actorAlbumFolder, canonicalAlbumIndexPath, isOfficialTier } from '../src/ranker-album-data.js'
import { jsonFile, list, normalSourceFile, row } from '../src/private-art.js'
import { rosterPath, universeFolders } from '../src/workspace-layout.mjs'

const ranker = join(platformContent, 'authoring', 'ranker')
const canon = row(jsonFile(normalSourceFile(ranker, join(ranker, 'neutral-roster', 'editions-v2.json'))))
const slots = new Map(list(canon.placements).map(row).map(slot =>
  [[slot.group, 'T' + slot.tier, slot.slot].join('/'), slot.soulId] as const))
const names = new Map(list(canon.souls).map(row).map(soul => [soul.id, soul.displayName] as const))
if (slots.size !== 200 || names.size !== 200) throw new Error('Install the complete neutral roster before checking art.')

for (const world of Object.values(universeFolders)) {
  const root = rosterPath(authoring, world)
  const index = row(jsonFile(normalSourceFile(root, canonicalAlbumIndexPath(root))))
  if (index.actorLayout !== 'stable-id' || index.canonRosterRevision !== canon.rosterRevision ||
      index.canonPlacementRevision !== canon.placementRevision) throw new Error(world + ' needs the canon album index.')
  const placed = new Set()
  for (const board of list(index.officialBoards).map(row)) {
    for (const member of list(board.members).map(row)) {
      const { identity, folder, tier, spot, name } = member
      const slot = [board.id, tier, spot].join('/')
      if (typeof identity !== 'string' || folder !== actorAlbumFolder(identity) || !isOfficialTier(String(tier)) ||
          slots.get(slot) !== identity || names.get(identity) !== name || placed.has(identity)) {
        throw new Error(world + ' has an invalid canon album placement.')
      }
      const card = row(jsonFile(normalSourceFile(root, join(root, folder, 'character.json'))))
      const placement = row(card.rankerPlacement)
      if (card.id !== identity || card.name !== name || card.franchise || card.rankerReference ||
          placement.board !== board.id || placement.band !== tier || placement.spot !== spot ||
          placement.revision !== index.canonPlacementRevision) throw new Error(world + ' has a stale actor card.')
      placed.add(identity)
    }
  }
  if (placed.size !== 200) throw new Error(world + ' has an incomplete canon roster.')
  console.log(JSON.stringify({ world, canonAlbums: placed.size, rosterRevision: canon.rosterRevision }))
}
