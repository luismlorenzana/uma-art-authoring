import { mkdtempSync, mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { legacyRosterRoot, relocatedRosterFile, rosterDirectories, rosterPathParts, rosterRoot, universeId, validateRankerTaxonomy, verifiedRosterRoot, workspaceFileParts } from './workspace-layout.mjs'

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

  it('resolves archived review bookmarks separately from the active review folder', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'uma-archive-layout-')))
    try {
      mkdirSync(rosterRoot(root, 'farm-life'), { recursive: true })
      const archive = join(root, 'uma-farm', 'archive')
      mkdirSync(archive)
      writeFileSync(join(archive, 'moved-paths.json'), JSON.stringify({
        schemaVersion: 1, kind: 'authoring-archive-paths', paths: {
          'roster/outfit-reviews': 'work/outfit-reviews',
          'roster/outfit-reviews/spring/v001': 'archive/roster/outfit-reviews/spring/v001',
          'work/unrelated': 'archive/../roster/actors',
          'work/guarded': 'archive/work/owner-private',
        },
      }))
      const old = ['uma-farm', 'roster', 'outfit-reviews', 'spring']
      const retired = ['uma-farm', 'archive', 'roster', 'outfit-reviews', 'spring', 'v001', 'review.html']
      expect(workspaceFileParts(root, [...old, 'v001', 'review.html'])).toEqual(retired)
      expect(workspaceFileParts(root, retired)).toEqual(retired)
      expect(workspaceFileParts(root, [...old, 'v002', 'review.html'])).toEqual(
        ['uma-farm', 'work', 'outfit-reviews', 'spring', 'v002', 'review.html'])
      expect(workspaceFileParts(root, ['uma-farm', 'archive', 'work', 'unregistered', 'review.html'])).toBeNull()
      expect(workspaceFileParts(root, ['uma-farm', 'work', 'guarded', 'render.png'])).toBeNull()
      expect(workspaceFileParts(root, ['uma-farm', 'work', 'unrelated', 'review.html'])).toBeNull()
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('serves normal expression references and intake files from their work paths', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'uma-layout-')))
    try {
      mkdirSync(rosterRoot(root, 'farm-life'), { recursive: true })
      const work = ['uma-farm', 'work', 'expressions']
      const reference = [...work, 'acting-references', '123', 'spring', 'v001', 'neutral.png']
      const intake = [...work, 'character-intake', '123', 'v001', 'review.html']
      expect(workspaceFileParts(root, reference)).toEqual(reference)
      expect(workspaceFileParts(root, intake)).toEqual(intake)
      expect(workspaceFileParts(root, [...reference.slice(0, -1), 'study.json'])).toBeNull()
      expect(workspaceFileParts(root, [...work, 'character-intake', '123', 'v001', 'prompt.txt'])).toBeNull()
      expect(workspaceFileParts(root, [...work, 'other-studies', 'review.html'])).toBeNull()
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
