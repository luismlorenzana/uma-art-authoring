import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { expect, test } from 'vitest'
import { profileFrame } from './profile-frame.js'

test('keeps the approved source pixels at native scale and rejects a stale Base Art pin', async () => {
  const pixels = Buffer.from(Array.from({ length: 48 }, (_, index) => index))
  const base = await sharp(pixels, { raw: { width: 4, height: 4, channels: 3 } }).png().toBuffer()
  const sha256 = createHash('sha256').update(base).digest('hex')
  const bounds = { left: 1, top: 1, size: 2 }
  const result = await profileFrame(base, sha256, bounds)
  expect(await sharp(result.png).raw().toBuffer()).toEqual(Buffer.concat([pixels.subarray(15, 21), pixels.subarray(27, 33)]))
  await expect(profileFrame(base, 'a'.repeat(64), bounds)).rejects.toThrow('pinned source')
  await expect(profileFrame(base, sha256, { ...bounds, left: 3 })).rejects.toThrow('outside Base Art')
})
