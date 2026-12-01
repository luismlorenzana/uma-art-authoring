import { crc32, deflateSync } from 'node:zlib'

/** Write the approved straight-alpha RGBA pixels as a lossless PNG. */
export function encodePortraitPNG(width, height, rgba) {
  const chunk = (type, data) => {
    const payload = Buffer.concat([Buffer.from(type), data])
    const result = Buffer.alloc(payload.length + 8)
    result.writeUInt32BE(data.length)
    payload.copy(result, 4)
    result.writeUInt32BE(crc32(payload), result.length - 4)
    return result
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  const stride = width * 4
  const rows = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) rows.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}
