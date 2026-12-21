import { isOfficialTier, officialTiers, safeAlbumId } from './ranker-album-data.js'

const legacyLabels = { uma: 'UMA', gen: 'GEN', hsr: 'HSR', wuwa: 'WUWA', zzz: 'ZZZ' }
const originTags: Record<string, string> = { uma: 'UMA', genshin: 'GEN', hsr: 'HSR', wuwa: 'WUWA', zzz: 'ZZZ', hi3: 'HI3', azurlane: 'AZL', granblue: 'GBF', arknights: 'AK', priconne: 'PCR' }
export const franchiseBoardIds = ['uma', 'gen', 'hsr', 'wuwa', 'zzz'] as const
const row = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''

export function franchiseTierBoards(plan: unknown) {
  const source = row(plan)
  const canon = row(source.rankerCanon)
  const rankings = rows(canon.franchiseRankings)
  const official = rows(canon.officialRoster)
  const boards = official.length ? franchiseBoardIds.map(id => {
    const base = official.find(board => board.id === id)
    const expanded = rankings.find(board => board.id === id)
    if (!base) throw new Error('The official Ranker roster is missing a franchise board.')
    const tiers = rows(base.tiers)
    if (tiers.length !== officialTiers.length || officialTiers.some(tier => !tiers.some(entry => entry.tier === tier)) ||
        tiers.some(tier => {
          const slots = rows(tier.slots)
          return slots.length !== 10 || new Set(slots.map(slot => slot.spot)).size !== 10 ||
            slots.some(slot => typeof slot.spot !== 'number' || !Number.isInteger(slot.spot) || slot.spot < 1 || slot.spot > 10 || !safeAlbumId(row(slot.pick).identity))
        })) throw new Error('The official Ranker roster needs ten filled slots in each of the four tiers.')
    return { ...base, id, label: base.label, tiers: [...tiers, ...rows(expanded?.tiers).filter(tier => !isOfficialTier(text(tier.tier)))] }
  }) : rankings
  return { release: text(source.release), boards: boards.flatMap(board => {
    const id = board.id
    if (!franchiseBoardIds.some(key => key === id)) return []
    const boardId = id as typeof franchiseBoardIds[number]
    const tiers = rows(board.tiers).flatMap(({ tier, label, slots }) => {
      if (typeof tier !== 'string' || !/^T(?:[1-9]|10)$/.test(tier)) return []
      const number = Number(tier.slice(1))
      const band = rows(canon.rankBands).find(band => band.id === tier)
      const picks = rows(slots).flatMap(({ spot, pick }) => {
        const { identity, id, name, franchise, face, art, characterId, outfitId } = row(pick)
        if (typeof spot !== 'number' || !Number.isInteger(spot) || spot < 1 || spot > 10 ||
            !safeAlbumId(id) || !safeAlbumId(identity) || typeof name !== 'string' || typeof franchise !== 'string') return []
        return [{ spot, identity, id, name, franchise: originTags[franchise] ?? franchise, source: franchise,
          face: text(face), art: text(art), characterId: typeof characterId === 'number' ? characterId : null,
          outfitId: typeof outfitId === 'number' ? outfitId : null }]
      }).sort((a, b) => a.spot - b.spot)
      return [{ tier, number, label: text(band?.label) || text(label) || (isOfficialTier(tier) ? 'Tier ' + number : 'DLC ' + (number - (official.length ? 4 : 5))), picks }]
    }).sort((a, b) => a.number - b.number)
    return [{ id: boardId, label: text(board.label) || legacyLabels[boardId], tiers }]
  }) }
}
