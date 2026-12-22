import { franchiseBoardIds } from './franchise-tiers.js'
import { galleryDocument } from './gallery-documents.js'
import { franchiseGalleryBoards, type FranchiseGalleryBoard, type Mounts, type Universe } from './gallery-data.js'

const row = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const soulId = /^soul-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const position = (group: unknown, tier: unknown, spot: unknown) => [group, tier, spot].join('/')

/** Only an album index from the verified cutover revision may claim an existing position. */
export function canonAlbumBoards(mounts: Mounts, universe: Universe) {
  const source = franchiseGalleryBoards(mounts, universe)
  const installed = [...source].sort((a, b) => a.id.localeCompare(b.id))
  if (installed.length === 5 && installed.every((board, index) => board.canonical && board.id === 'group-' + (index + 1) &&
      board.members.length === 40 && board.members.every(member => member.identity && soulId.test(member.identity)))) {
    const members = installed.flatMap(board => board.members)
    if (new Set(members.map(member => member.identity)).size !== 200) throw new Error('A canon album appears twice.')
    return installed.map(board => ({ ...board, soulNames: true as const,
      members: board.members.map(member => ({ ...member, canonId: member.identity })) }))
  }
  if (!mounts.canonRoster) return
  let pack
  try { pack = row(galleryDocument(mounts.canonRoster)) } catch { return }
  const albums = row(pack.albums)
  const groups = rows(pack.groups)
  const order = albums.groups
  if (pack.schemaVersion !== 1 || !Array.isArray(order) || order.length !== 5 || new Set(order).size !== 5 ||
      !groups.every(({ id }) => typeof id === 'string' && /^group-[1-5]$/.test(id) && order.includes(id))) return
  if (source.length !== 5 || source.some(board => !board.canonical || board.revision !== albums.sourceRevision)) return
  const display = new Map(rows(pack.souls).map(soul => [soul.id, soul.displayName]))
  const placements = rows(pack.placements)
  const bySlot = new Map(placements.map(slot => [position(slot.group, slot.tier, slot.slot), slot.soulId]))
  if (display.size !== 200 || bySlot.size !== 200 || groups.length !== 5) return
  const mapped: FranchiseGalleryBoard[] = []
  const ids = new Set<string>()
  for (const board of source) {
    const id = order[franchiseBoardIds.findIndex(candidate => candidate === board.id)]
    if (typeof id !== 'string' || !/^group-[1-5]$/.test(id) || board.members.length !== 40) return
    const members = []
    for (const member of board.members) {
      const canonicalId = bySlot.get(position(id, Number(member.tier.slice(1)), member.spot))
      const name = display.get(canonicalId)
      if (typeof canonicalId !== 'string' || !soulId.test(canonicalId) || ids.has(canonicalId) || typeof name !== 'string') return
      ids.add(canonicalId)
      members.push({ ...member, name, canonId: canonicalId })
    }
    mapped.push({ ...board, id, label: 'Group ' + id.slice(-1), members, soulNames: true, sourceBoard: board.id })
  }
  return mapped.sort((a, b) => a.id.localeCompare(b.id))
}
