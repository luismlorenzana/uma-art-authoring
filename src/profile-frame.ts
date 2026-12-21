import { createHash } from 'node:crypto'
import sharp from 'sharp'

const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

export interface ProfileFrameBounds {
  left: number
  top: number
  size: number
}

/** Extract the source pixels used to check the framing and wardrobe of a generated portrait. */
export async function profileFrame(source: Uint8Array, sourceSha256: string, bounds: ProfileFrameBounds) {
  if (digest(source) !== sourceSha256) throw new Error('Base Art bytes differ from the pinned source')
  const { left, top, size } = bounds
  if (![left, top, size].every(Number.isSafeInteger) || left < 0 || top < 0 || size < 1) {
    throw new Error('The frame requires whole pixel coordinates and a positive size')
  }
  const image = sharp(source)
  const { format, width, height } = await image.metadata()
  if (format !== 'png' || !width || !height) throw new Error('Base Art must be a PNG')
  if (left + size > width || top + size > height) throw new Error('The frame runs outside Base Art')
  const png = await image.extract({ left, top, width: size, height: size }).png().toBuffer()
  return { png, sha256: digest(png), width: size, height: size }
}
