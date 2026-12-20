import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const counts = { published: 1, changed: 0, unpublished: 0, refused: 0 }
  const result = { uploaded: [], unchanged: 1, withdrawn: [], kept: [], refused: [], indexed: false, flagged: [],
    states: 1, publication: { state: 'published', bases: 1, faces: 1, counts } }
  return { game: vi.fn(), master: vi.fn(() => ({ status: 0 })), counts, result, enemy: vi.fn(() => result),
    read: vi.fn<(path: string) => { text: string; generation: string } | null>(() => null),
    portraits: vi.fn(() => result), looks: vi.fn((..._args: unknown[]) => result) }
})
vi.mock('node:child_process', () => ({ spawnSync: mocks.master }))
vi.mock('../paths.mjs', () => ({ platform: '/platform', content: '/content' }))
vi.mock('./game-release.js', () => ({ publishCyberpunkGame: mocks.game }))
vi.mock('./lib.js', () => ({ approvedDir: () => '/approved', authoring: '/authoring', bucketRemote: () => ({ read: mocks.read }), BUCKET: 'test',
  isUniverse: () => true, keyOf: (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  mirror: '/mirror', push: mocks.looks, remoteAt: () => ({ read: mocks.read }), universesIn: () => ['cyberpunk', 'farm-life'] }))
vi.mock('./enemies.js', () => ({ enemiesDir: () => '/enemies', enemyMirror: '/mirror', enemyPrefix: (u: string) => `enemy-art/${u}`,
  enemySlice: () => ({ counts: mocks.counts }), enemyUniverses: () => ['cyberpunk'], pushEnemies: mocks.enemy }))
vi.mock('./portraits.js', () => ({ portraitsDir: () => '/portraits', portraitUniverses: () => ['cyberpunk', 'farm-life'], pushPortraits: mocks.portraits }))
vi.mock('./art-categories.js', () => ({ isArtCategory: (v: string) => ['combat-sprites', 'character-sprites'].includes(v), supportsCategory: () => true }))

const original = process.argv
async function run(args: string[]) {
  vi.resetModules()
  process.argv = ['node', 'push.ts', ...args]
  const exit = vi.spyOn(process, 'exit').mockImplementation(() => { throw new Error('test exit') })
  vi.spyOn(console, 'log').mockImplementation(() => {})
  try { await import('./push.js') } catch (error) { if (!(error instanceof Error) || error.message !== 'test exit') throw error }
  finally { exit.mockRestore(); process.argv = original }
}
afterEach(() => { vi.restoreAllMocks(); vi.clearAllMocks(); process.exitCode = 0 })

describe('native publishing routes', () => {
  it.each([
    [[], 'looks'], [['--portraits'], 'portraits'], [['--enemies'], 'enemies'],
    [['--category', 'combat-sprites'], 'combat-sprites'],
  ])('forwards %j to the scoped game event %s after Platform succeeds', async (flags, event) => {
    await run(['cyberpunk', ...flags, '--only', 'officer-one', '--dry-run'])
    expect(mocks.game).toHaveBeenCalledWith(expect.objectContaining({ universe: 'cyberpunk', event, only: ['officer-one'], dryRun: true, release: true }))
    expect(mocks.master).not.toHaveBeenCalled()
  })
  it('forwards the signed expression retirement set to the scoped portrait publisher', async () => {
    const retiredHash = 'a'.repeat(64)
    mocks.read.mockReturnValueOnce({ generation: '1', text: JSON.stringify({
      schemaVersion: 1, kind: 'derived-art-retirement', universe: 'cyberpunk', expressions: [retiredHash], sprites: [],
    }) })
    await run(['cyberpunk', '--portraits', '--dry-run'])
    expect(mocks.read).toHaveBeenCalledWith('derived-retirement.json')
    expect(mocks.portraits).toHaveBeenCalledWith('cyberpunk', '/portraits', '/mirror', expect.any(Object), expect.any(String),
      expect.objectContaining({ retiredPieces: new Set([retiredHash]) }))
  })
  it('keeps DLC looks local and forwards exact old Base Art retirements', async () => {
    const digest = 'a'.repeat(64)
    mocks.read.mockReturnValueOnce({ generation: '1', text: JSON.stringify({
      schemaVersion: 1, kind: 'derived-art-retirement', universe: 'farm-life',
      expressions: [], sprites: [], baseArt: [digest], officialRosterOnly: true,
    }) }).mockReturnValueOnce({ generation: '2', text: JSON.stringify({ rankerCanon: {
      schemaVersion: 1, franchiseRankings: [{ tiers: [
        { tier: 'T1', slots: [{ pick: { identity: 'invented-main', name: 'Main Hero' } }] },
        { tier: 'T5', slots: [{ pick: { identity: 'invented-dlc', name: 'Local DLC' } }] },
      ] }],
    } }) })
    await run(['farm-life', '--dry-run'])
    const options = mocks.looks.mock.calls[0]?.[5] as unknown as {
      retiredBaseArt: ReadonlySet<string>; eligibleCharacter(name: string): boolean
    }
    expect(options.retiredBaseArt).toEqual(new Set([digest]))
    expect(options.eligibleCharacter('Main Hero')).toBe(true)
    expect(options.eligibleCharacter('Local DLC')).toBe(false)
  })
  it('keeps Cyberpunk enemy looks local while the signed board pause applies', async () => {
    mocks.read.mockReturnValueOnce({ generation: '1', text: JSON.stringify({
      schemaVersion: 1, kind: 'derived-art-retirement', universe: 'cyberpunk',
      expressions: [], sprites: [], enemyGalleryPaused: true,
    }) })
    await run(['cyberpunk', '--enemies'])
    expect(mocks.enemy).not.toHaveBeenCalled()
    expect(mocks.game).not.toHaveBeenCalled()
  })
  it('rejects the retired Weapons category before publishing', async () => {
    await expect(run(['cyberpunk', '--category', 'weapons'])).rejects.toThrow(/supported art category/)
    expect(mocks.game).not.toHaveBeenCalled()
  })
  it('keeps Farm on its existing master-data release command', async () => {
    await run(['farm-life'])
    expect(mocks.master).toHaveBeenCalledWith(expect.any(String), ['-s', 'art:release', 'farm-life'], expect.any(Object))
  })
  it('publishes Farm Character Sprites without running the master-data release', async () => {
    await run(['farm-life', '--category', 'character-sprites', '--only', 'resident-one'])
    expect(mocks.master).not.toHaveBeenCalled()
  })
  it('does not invoke the game when Platform refuses damaged enemy art', async () => {
    mocks.enemy.mockReturnValueOnce({ ...mocks.result, refused: [{ kind: 'damaged', id: 'officer-one', why: 'changed hash' }] } as never)
    await run(['cyberpunk', '--enemies'])
    expect(mocks.game).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
  })
})
