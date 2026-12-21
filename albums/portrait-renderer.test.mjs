import { describe, expect, it, vi } from 'vitest'
import { createPortraitRenderer } from './portrait-pixels.mjs'

const at = { x: 0, y: 0 }
const pixel = (...rgba) => ({ width: 1, height: 1, data: new Uint8ClampedArray(rgba) })

describe('portrait renderer', () => {
  it('assembles the same expression using each outfit’s own tile and Neutral', async () => {
    const assets = {
      'spring-neutral': pixel(0, 0, 0, 255), 'spring-shy': pixel(200, 0, 0, 128),
      'outdoors-neutral': pixel(100, 100, 100, 255), 'outdoors-shy': pixel(0, 0, 200, 128),
    }
    const present = vi.fn()
    const render = createPortraitRenderer({ loadPixels: async url => assets[url], present })
    await render({ base: 'spring-neutral', face: 'spring-shy', at }, 'Spring · Shy')
    await render({ base: 'outdoors-neutral', face: 'outdoors-shy', at }, 'Outdoors · Shy')
    expect(present.mock.calls).toEqual([
      [{ kind: 'pixels', ...pixel(100, 0, 0, 255) }, 'Spring · Shy'],
      [{ kind: 'pixels', ...pixel(50, 50, 150, 255) }, 'Outdoors · Shy'],
    ])
  })

  it('shows a whole portrait without reading the base and can fall back to a recorded tile', async () => {
    const loadImage = vi.fn().mockResolvedValueOnce('image element').mockRejectedValueOnce(new Error('Missing image'))
    const assets = { neutral: pixel(10, 30, 90, 0), tile: pixel(95, 65, 45, 255) }
    const loadPixels = vi.fn(async url => assets[url])
    const present = vi.fn()
    const render = createPortraitRenderer({ loadImage, loadPixels, present })
    const request = { image: 'whole', base: 'neutral', face: 'tile', at }
    await render(request, 'Replacement')
    expect(present).toHaveBeenLastCalledWith({ kind: 'image', image: 'image element' }, 'Replacement')
    expect(loadPixels).not.toHaveBeenCalled()
    await render(request, 'Fallback')
    expect(present).toHaveBeenLastCalledWith({ kind: 'pixels', ...assets.tile }, 'Fallback')
  })

  it('keeps the last frame when a request fails and only displays the latest rapid selection', async () => {
    let finishSlow, failSlow
    const slowLoad = new Promise(resolve => { finishSlow = resolve })
    const slowFailure = new Promise((_, reject) => { failSlow = reject })
    const loadImage = vi.fn().mockResolvedValueOnce('previous').mockReturnValueOnce(slowLoad)
      .mockReturnValueOnce(slowFailure).mockResolvedValueOnce('neutral').mockRejectedValueOnce(new Error('Unavailable'))
    const present = vi.fn()
    const render = createPortraitRenderer({ loadImage, present })
    await render({ image: 'previous' }, 'Previous outfit')
    const angry = render({ image: 'slow' }, 'Angry')
    const shy = render({ image: 'slow-failure' }, 'Shy')
    expect(present).toHaveBeenCalledTimes(1)
    await render({ image: 'neutral' }, 'Neutral')
    finishSlow('stale')
    failSlow(new Error('Stale failure'))
    await expect(angry).resolves.toBe(false)
    await expect(shy).resolves.toBe(false)
    await expect(render({ image: 'broken' }, 'Broken')).rejects.toThrow('Unavailable')
    expect(present).toHaveBeenCalledTimes(2)
    expect(present).toHaveBeenLastCalledWith({ kind: 'image', image: 'neutral' }, 'Neutral')
  })
})
