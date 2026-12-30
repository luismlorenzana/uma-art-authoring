import type { FranchiseGalleryBoard, Entry, Universe } from './gallery-data.js'
import { worldSlug } from './art-layout.js'

export const tierKeys = ['T1', 'T2', 'T3', 'T4'] as const
export const groupKeys = ['group-1', 'group-2', 'group-3', 'group-4', 'group-5'] as const

export function groupTitle(id: string) {
  return 'Group ' + id.slice('group-'.length)
}

export function tierTitle(code: string) {
  return 'Tier ' + code.slice(1)
}

export function tierRoot(universe: Universe, tier: string) {
  return '/character-art/' + worldSlug(universe) + '/tier-' + tier.slice(1)
}

export function memberPath(universe: Universe, board: FranchiseGalleryBoard, entry: Entry) {
  const subject = entry.canonId ?? entry.identity ?? entry.id
  return tierRoot(universe, entry.tier) + '/' + board.id + '/' + encodeURIComponent(subject)
}

export function albumRoster(boards: FranchiseGalleryBoard[]) {
  const byGroup = new Map(boards.map(board => [board.id, board]))
  return tierKeys.flatMap(tier => groupKeys.flatMap(id => {
    const board = byGroup.get(id)
    if (!board) return []
    const actors = board.members.filter(item => item.tier === tier)
      .sort((a, b) => (a.spot ?? Infinity) - (b.spot ?? Infinity) || a.name.localeCompare(b.name, 'en'))
    return actors.map(entry => ({ board, entry, tier }))
  }))
}
