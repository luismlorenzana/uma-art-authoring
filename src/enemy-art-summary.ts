import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { content, platformContent } from '../paths.mjs'

/** Ranked foes are separate from the Human/Elf/Devil/Angel authoring cast. */
export function enemyArtSummary(universe: 'cyberpunk' | 'high-fantasy' | 'farm-life') {
  const game = universe === 'cyberpunk' ? 'cyberpunk' : 'quest'
  const plans = [
    join(platformContent, 'authoring', 'ranker', 'plan.json'),
    join(content, 'authoring', 'enemy-art', 'ranker-plan.json'),
  ].filter(file => existsSync(file)).map(file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) as {
    generatedAt?: string; enemyRanks?: Record<string, unknown>
  })
  const board = plans.filter(plan => plan.enemyRanks?.[game])
    .sort((a, b) => Date.parse(b.generatedAt ?? '') - Date.parse(a.generatedAt ?? ''))[0]?.enemyRanks?.[game]
  if (!board) return null
  const count = (node: unknown): number => {
    if (Array.isArray(node)) return node.reduce((sum, part: unknown) => sum + count(part), 0)
    if (!node || typeof node !== 'object') return 0
    const record = node as Record<string, unknown>
    return record.pick ? 1 : Object.values(record).reduce<number>((sum, part) => sum + count(part), 0)
  }
  return count(board)
}
