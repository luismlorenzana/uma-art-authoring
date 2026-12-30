import { describe, expect, it } from 'vitest'
import { parseDerivedRetirements, retirePortraitPieces } from './derived-retirements.js'
import { planPush, type Collection } from './lib.js'

const oldHash = 'a'.repeat(64)
const newHash = 'b'.repeat(64)
const source = (universe = 'farm-life') => JSON.stringify({
  schemaVersion: 1, kind: 'derived-art-retirement', universe,
  expressions: [oldHash], sprites: [oldHash],
})

describe('the derived art retirement inventory', () => {
  it('rejects entries from another world and malformed digests', () => {
    expect(() => parseDerivedRetirements(source(), 'cyberpunk')).toThrow('Invalid derived art retirement')
    expect(() => parseDerivedRetirements(source().replace(oldHash, 'placeholder'), 'farm-life')).toThrow('SHA-256')
  })

  it('keeps new portrait layers and only publishes states with both approved pieces', () => {
    const { expressions } = parseDerivedRetirements(source(), 'farm-life')
    const oldBase = { id: 'old-base', sha256: oldHash }
    const currentBase = { id: 'current-base', sha256: newHash }
    const oldFace = { id: 'old-face', sha256: oldHash }
    const newFace = { id: 'new-face', sha256: newHash }
    const current = { base: currentBase.id, face: newFace.id }
    const neutral = { base: currentBase.id, face: null }
    const portrait = { id: 'current-portrait', sha256: newHash }
    const flattened = { ...neutral, portrait: portrait.id }
    const set = {
      bases: [oldBase, currentBase], faces: [oldFace, newFace],
      portraits: [{ id: 'old-portrait', sha256: oldHash }, portrait],
      states: [current, neutral, flattened, { ...neutral, portrait: 'old-portrait' },
        { base: oldBase.id, face: newFace.id }, { base: currentBase.id, face: oldFace.id }],
    }
    expect(retirePortraitPieces(set, expressions)).toEqual({
      bases: [currentBase], faces: [newFace], portraits: [portrait], states: [current, neutral, flattened],
    })
  })

  it('retires standard and Duo splashes by exact digest while keeping the Base Art and new splash', () => {
    const { splashes } = parseDerivedRetirements(JSON.stringify({
      schemaVersion: 1, kind: 'derived-art-retirement', universe: 'cyberpunk',
      sprites: [], expressions: [], splashes: [oldHash],
    }), 'cyberpunk')
    expect(parseDerivedRetirements(source(), 'farm-life').splashes.size).toBe(0)
    const image = (id: string, sha256: string) => ({
      id, sha256, character: 'Fixture', outfit: 'body-armor', title: 'Fixture', image: id + '.png', file: id + '.png',
      bytes: 20, width: 12, height: 14, approvedOn: '2026-01-01',
    })
    const collection: Collection = {
      universe: 'cyberpunk', title: 'Fixture', style: null, revision: 2,
      looks: [image('base', oldHash), { ...image('old-one', oldHash), kind: 'splash' },
        { ...image('old-duo', oldHash), kind: 'splash', category: 'duo-splash' },
        { ...image('new-one', newHash), kind: 'splash' }],
      refused: [], order: ['base', 'old-one', 'old-duo', 'new-one'],
    }
    const before = planPush(collection, null, '2026-01-02').index
    expect(before.looks.some(look => look.category === 'duo-splash')).toBe(false)
    const old = before.looks.find(look => look.id === 'old-one')!
    before.looks.push({ ...old, id:'old-duo',category:'duo-splash' })
    const next = planPush(collection, before, '2026-01-03', undefined, new Set(), splashes)
    expect(next.withdrawn).toEqual(['old-duo', 'old-one'])
    expect(next.index.looks.map(look => look.id)).toEqual(['base', 'new-one'])

    const replacement = { ...collection, looks: collection.looks.map(look =>
      look.id === 'old-one' ? { ...look, sha256: newHash } : look) }
    const scoped = planPush(replacement, before, '2026-01-03', look => look.id === 'base', new Set(), splashes)
    expect(scoped.withdrawn).toEqual(['old-duo', 'old-one'])
    expect(scoped.index.looks.map(look => look.id)).toEqual(['base', 'new-one'])
    expect(scoped.upload).toEqual([])
  })

  it('blocks all local sheets and paired scenes and preserves the scoped retirement mechanism for remote digests', () => {
    const { sprites } = parseDerivedRetirements(source(), 'farm-life')
    const look = (id: string, sha256: string, category?: 'character-sprites') => ({
      id, sha256, character: 'Fixture', outfit: 'spring', title: 'Fixture', image: id + '.png', file: id + '.png',
      bytes: 20, width: 12, height: 14, approvedOn: '2026-01-01', ...(category ? { category } : {}),
    })
    const collection: Collection = {
      universe: 'farm-life', title: 'Fixture', style: null, revision: 1,
      looks: [look('old-sprite', oldHash, 'character-sprites'), look('new-sprite', newHash, 'character-sprites'),
        look('base', oldHash), { ...look('splash', oldHash), kind: 'splash', category: 'duo-splash' }],
      refused: [], order: ['old-sprite', 'new-sprite', 'base', 'splash'],
    }
    const before = planPush(collection, null, '2026-01-02').index
    expect(before.looks.map(item => item.id)).toEqual(['base'])
    const base = before.looks[0]!
    // A remote catalog can still carry selections made before retirement.
    before.looks.unshift({ ...base, id:'old-sprite',category:'character-sprites' },
      { ...base, id:'new-sprite',sha256:newHash,category:'character-sprites' })
    before.looks.push({ ...base, id:'splash',kind:'splash',category:'duo-splash' })
    const next = planPush(collection, before, '2026-01-03', item => item.category === 'character-sprites', sprites)
    expect(next.withdrawn).toEqual(['old-sprite'])
    expect(next.index.looks.map(item => item.id)).toEqual(['new-sprite', 'base', 'splash'])
    expect(next.upload).toEqual([])
  })
})
