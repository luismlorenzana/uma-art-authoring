import { existsSync } from 'node:fs'
import { join } from 'node:path'

export const BOSS_LAYOUT = 'bosses-layout.json'

/** @param {string} enemies */
export function unifiedBosses(enemies) {
  return existsSync(join(enemies, BOSS_LAYOUT))
}
