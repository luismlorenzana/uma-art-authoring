import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { ownerPrivatePath } from './owner-private-boundary.js'

export const officialTiers = ['T1', 'T2', 'T3', 'T4'] as const
/** Every Heroine has the same kind of album. The five boards group them; nobody has a rank or a role (UC60). */
export type FranchiseAlbumKind = 'characters' | 'franchise'
export interface FranchiseBoardMember extends AlbumMember {
  album: FranchiseAlbumKind
}
export interface FranchiseBoard {
  id: string
  label: string
  tierLabels?: Record<string, string>
  members: FranchiseBoardMember[]
}
export interface AlbumMember {
  identity: string
  key: string
  name: string
  folder: string
  tier: string
  spot?: number
  rankerReference?: string
  franchiseReference?: { art: string; face: string; release: string }
}
export interface RankerAlbumIndex {
  schemaVersion: 1
  kind: 'ranker-albums'
  revision: number
  publishedAt: string
  franchiseRevision?: number
  questLayout?: 'franchise-cast'
  actorLayout?: 'stable-id'
  officialBoards?: FranchiseBoard[]
  dlcBoards?: FranchiseBoard[]
  /** Characters who left the boards. Their albums stay under the same stable identity. */
  history?: FranchiseBoardMember[]
  tierLabels?: Record<string, string>
  franchiseBoards?: FranchiseBoard[]
  albums: { characters?: (AlbumMember & { album?: FranchiseAlbumKind })[] }
}

export const albumIndexFile = 'ranker-albums.json'
export const safeAlbumId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(value)
export const isOfficialTier = (tier: string) => officialTiers.some(value => value === tier)
export function selectAuthoringBand(tier?: string, dlc?: string) {
  if (dlc !== undefined) {
    if (tier !== undefined || !/^[1-4]$/.test(dlc)) throw new Error('Choose one DLC from 1 to 4.')
    return 'T' + (Number(dlc) + 4)
  }
  if (tier !== undefined && !/^[1-4]$/.test(tier)) throw new Error('Choose an official tier from 1 to 4.')
  return tier === undefined ? undefined : 'T' + tier
}
export const isFranchiseAlbumTier = (tier: string) => isOfficialTier(tier) || tier === 'T5' || tier === 'T6'
export const actorAlbumFolder = (identity: string) => 'actors/' + identity
export const canonicalAlbumIndexPath = (root: string) => join(root, 'ranker', 'character-index.json')
export function albumIndexPath(root: string) {
  const canonical = canonicalAlbumIndexPath(root)
  return existsSync(canonical) ? canonical : join(root, 'cast', albumIndexFile)
}
export function normalizeAlbumIndex<T>(value: T): T {
  if (!value || typeof value !== 'object' || !('actorLayout' in value) || value.actorLayout !== 'stable-id') return value
  const index = value as unknown as RankerAlbumIndex
  const official = index.officialBoards ?? [], dlc = index.dlcBoards ?? []
  const franchiseBoards = official.map(board => {
    const extra = dlc.find(candidate => candidate.id === board.id)
    return { ...board, members: [...board.members, ...(extra?.members ?? [])] }
  })
  return { ...value, albums: { characters: [...franchiseBoards.flatMap(board => board.members), ...(index.history ?? [])] }, franchiseBoards }
}
export function canonicalAlbumIndex(index: RankerAlbumIndex) {
  const { franchiseBoards = [], officialBoards: _oldOfficial, dlcBoards: _oldDlc,
    albums: _albums, questLayout: _oldQuest, ...fields } = index
  const split = (official: boolean) => franchiseBoards.map(board => ({
    ...board, members: board.members.filter(member => isOfficialTier(member.tier) === official),
  }))
  return { ...fields, actorLayout: 'stable-id',
    officialBoards: split(true), dlcBoards: split(false) }
}
export function renderRosterChecklist(world: string, revision: number, boards: FranchiseBoard[], official: boolean) {
  const title = official ? 'Official roster' : 'DLC'
  return '# ' + title + ' authoring checklist\n\nRanker revision ' + revision + '\n\n' +
    boards.map(board => '## ' + board.label + '\n\n' + board.members.filter(member => isOfficialTier(member.tier) === official).map(member =>
      '- [ ] ' + (board.tierLabels?.[member.tier] ?? member.tier) + ' · ' + member.spot + ' · ' + member.name +
      ' ([album](http://127.0.0.1:4323/character-art/' + world + '/' + board.id + '/' + member.identity + '))').join('\n')).join('\n\n') + '\n'
}

export const questCharacterFolder = (identity: string) => 'franchise-cast/' + identity

export function isSafeAlbumFolder(folder: unknown, type: FranchiseAlbumKind, identity?: unknown) {
  if (typeof folder !== 'string' || ownerPrivatePath(folder) || folder.split('/').includes('art-private')) return false
  if (/^actors\/[a-z0-9][a-z0-9-]*$/.test(folder)) return identity === undefined ||
    (safeAlbumId(identity) && folder === actorAlbumFolder(identity))
  if (safeAlbumId(identity) && folder === questCharacterFolder(identity)) return true
  return type === 'franchise' ? /^franchise-cast\/[a-z0-9][a-z0-9-]*$/.test(folder) : /^characters\/[a-z0-9][a-z0-9-]*$/.test(folder)
}
