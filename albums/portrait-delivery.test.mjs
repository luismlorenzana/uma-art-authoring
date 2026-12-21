import { describe, expect, it } from 'vitest'
import { encodePortraitPNG } from './encode-portrait-png.mjs'
import { composePortraitRGBA, decodePortraitPNG } from './portrait-pixels.mjs'
import { countProtectedPixelChanges, planPortraitDelivery, samePortrait } from './portrait-delivery.mjs'

const window = { x: 1, y: 0, width: 2, height: 1 }
const png = (...pixels) => ({ width: 3, height: 1, data: Uint8ClampedArray.from(pixels.flat()) })
const neutral = png([40, 60, 100, 255], [10, 40, 60, 255], [80, 70, 30, 0])

describe('finished portrait delivery', () => {
  it('counts changes only where the Neutral must be protected', () => {
    const protection = png([255, 255, 255, 255], [0, 0, 0, 0], [255, 255, 255, 255])
    const inside = png([40, 60, 100, 255], [90, 100, 120, 255], [80, 70, 30, 0])
    const changedEdge = png([41, 60, 100, 255], [90, 100, 120, 255], [80, 70, 30, 128])
    expect(countProtectedPixelChanges(neutral, inside, protection)).toBe(0)
    expect(countProtectedPixelChanges(neutral, changedEdge, protection)).toBe(2)
    expect(() => countProtectedPixelChanges(neutral, inside, { ...protection, width: 2 })).toThrow(/same canvas/)
  })

  it('derives and decodes a literal replacement tile with exact visible color and alpha', async () => {
    const finished = png([40, 60, 100, 255], [30, 75, 10, 255], [145, 35, 90, 100])
    const plan = planPortraitDelivery(neutral, finished, window)
    expect(plan.kind).toBe('tile')
    const tile = await decodePortraitPNG(encodePortraitPNG(plan.image.width, plan.image.height, plan.image.data))
    expect(samePortrait({ ...neutral, data: composePortraitRGBA(neutral, tile, plan.at, { sourceOver: true }) }, finished)).toBe(true)
  })

  it('keeps the whole portrait when a change falls outside the tile or reduces base opacity', () => {
    const outside = png([41, 60, 100, 255], [10, 40, 60, 255], [80, 70, 30, 0])
    const lowerAlpha = png([40, 60, 100, 255], [10, 40, 60, 150], [80, 70, 30, 0])
    for (const finished of [outside, lowerAlpha]) {
      expect(planPortraitDelivery(neutral, finished, window)).toEqual({ kind: 'portrait', image: finished, at: null })
    }
  })
})
