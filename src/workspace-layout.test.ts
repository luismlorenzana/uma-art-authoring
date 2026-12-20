import { mkdtempSync, mkdirSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { legacyRosterRoot, relocatedRosterFile, rosterDirectories, rosterPathParts, rosterRoot, universeId, validateRankerTaxonomy, verifiedRosterRoot } from './workspace-layout.mjs'

describe('workspace layout', () => {
  it('normalizes the three canonical names without changing publication IDs', () => {
    expect(['uma-farm', 'uma-cyberpunk', 'uma-quest'].map(universeId)).toEqual(['farm-life', 'cyberpunk', 'high-fantasy'])
    expect(universeId('cyberpunk')).toBe('cyberpunk')
    expect(universeId('unknown')).toBeUndefined()
  })

  it('accepts the published taxonomy and refuses a cross-wired enemy board', () => {
    const taxonomy = { schemaVersion: 1, characterRoot: 'character-art', enemyRoot: 'enemy-art', universes: [
      { id: 'uma-farm', legacy: 'farm-life', enemyBoard: null },
      { id: 'uma-cyberpunk', legacy: 'cyberpunk', enemyBoard: 'cyberpunk' },
      { id: 'uma-quest', legacy: 'high-fantasy', enemyBoard: 'quest' },
    ] }
    expect(() => validateRankerTaxonomy({ artTaxonomy: taxonomy })).not.toThrow()
    taxonomy.universes[2]!.enemyBoard = 'cyberpunk'
    expect(() => validateRankerTaxonomy({ artTaxonomy: taxonomy })).toThrow(/enemy board/)
  })

  it('enumerates the exact relocated roster and rejects a link escaping to another world', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'uma-layout-')))
    try {
      const parent = legacyRosterRoot(root, '')
      const old = legacyRosterRoot(root, 'farm-life')
      const target = rosterRoot(root, 'farm-life')
      const unrelated = rosterRoot(root, 'high-fantasy')
      for (const dir of [parent, target, unrelated]) mkdirSync(dir, { recursive: true })
      const mode = process.platform === 'win32' ? 'junction' : 'dir'
      symlinkSync(target, old, mode)
      symlinkSync(unrelated, legacyRosterRoot(root, 'cyberpunk'), mode)
      expect(rosterDirectories(root, parent)).toEqual(['farm-life'])
      expect(verifiedRosterRoot(parent, 'farm-life', root)).toBe(target)
      expect(() => verifiedRosterRoot(parent, 'cyberpunk', root)).toThrow(/redirects outside/)
      const suffix = ['approved', 'review.html']
      expect(rosterPathParts(root, parent, join(target, ...suffix))).toEqual(['farm-life', ...suffix])
      expect(rosterPathParts(root, parent, join(unrelated, ...suffix))).toBeNull()
      expect(relocatedRosterFile(root, parent, join(old, ...suffix), join(target, ...suffix), root)).toBe(true)
      expect(relocatedRosterFile(root, parent, join(old, ...suffix), join(unrelated, ...suffix), root)).toBe(false)
      expect(relocatedRosterFile(root, unrelated, join(old, ...suffix), join(target, ...suffix), root)).toBe(false)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
