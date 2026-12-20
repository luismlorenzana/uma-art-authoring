import { composePortraitRGBA } from './portrait-pixels.mjs'

function equalPixel(left, li, right, ri) {
  return left[li + 3] === right[ri + 3] && (left[li + 3] === 0 ||
    (left[li] === right[ri] && left[li + 1] === right[ri + 1] && left[li + 2] === right[ri + 2]))
}

export function samePortrait(left, right) {
  if (left.width !== right.width || left.height !== right.height) return false
  return left.data.every((alpha, i) => i % 4 !== 3 || equalPixel(left.data, i - 3, right.data, i - 3))
}

export function countProtectedPixelChanges(neutral, finished, protection) {
  if (neutral.width !== finished.width || neutral.height !== finished.height ||
    neutral.width !== protection.width || neutral.height !== protection.height) {
    throw Error('Protected pixels, Neutral, and finished portrait must share the same canvas')
  }
  let count = 0
  for (let i = 0; i < neutral.data.length; i += 4) {
    if (protection.data[i + 3] !== 0 && !equalPixel(neutral.data, i, finished.data, i)) count++
  }
  return count
}

export function portraitWindow(image, window) {
  const { x, y, width, height } = window ?? {}
  if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 || height < 1 ||
    x + width > image.width || y + height > image.height) throw Error('Portrait window outside image')
  const data = new Uint8ClampedArray(width * height * 4)
  for (let row = 0; row < height; row++) {
    const start = ((y + row) * image.width + x) * 4
    data.set(image.data.subarray(start, start + width * 4), row * width * 4)
  }
  return { width, height, data }
}

/**
 * Try a sparse, literal copy of the finished pixels in the game window.
 * Only use the tile if source-over reproduces the finished visible pixels.
 */
export function planPortraitDelivery(neutral, finished, window) {
  if (neutral.width !== finished.width || neutral.height !== finished.height) {
    throw Error('Finished portrait and neutral must have identical dimensions')
  }
  const tile = portraitWindow(finished, window)
  const previous = portraitWindow(neutral, window)
  for (let i = 0; i < tile.data.length; i += 4) {
    if (equalPixel(tile.data, i, previous.data, i)) tile.data.fill(0, i, i + 4)
  }
  const at = { x: window.x, y: window.y }
  const composite = { ...neutral, data: composePortraitRGBA(neutral, tile, at, { sourceOver: true }) }
  return samePortrait(composite, finished)
    ? { kind: 'tile', image: tile, at }
    : { kind: 'portrait', image: finished, at: null }
}
