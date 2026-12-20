import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const cache = join(tmpdir(), 'uma-art-gallery-profiles-v1')
const pending = new Map<string, Promise<Buffer>>()

export async function galleryProfile(file: string) {
  const source = await stat(file)
  const key = createHash('sha256').update(JSON.stringify([file, source.dev, source.ino, source.size, source.mtimeMs, source.ctimeMs])).digest('hex')
  const destination = join(cache, key + '.webp')
  let job = pending.get(key)
  if (!job) {
    job = readFile(destination).catch(async () => {
      const image = sharp(file, { limitInputPixels: 24_000_000 })
      const { width, height } = await image.metadata()
      if (!width || !height) throw new Error('The album base has no image dimensions.')
      // Match the Ranker framing for approved full-body bases.
      const square = Math.min(width, height)
      const side = Math.max(1, Math.floor(square / 2.7))
      const bytes = await image.extract({ left: Math.floor((width - side) / 2), top: Math.floor((square - side) * 0.08),
        width: side, height: side }).resize(384, 384, { withoutEnlargement: true })
        .webp({ quality: 94, alphaQuality: 100 }).toBuffer()
      const temp = join(cache, randomUUID() + '.tmp')
      try {
        await mkdir(cache, { recursive: true })
        await writeFile(temp, bytes, { flag: 'wx' })
        await rename(temp, destination)
      } catch {
        // The loopback gallery can still return the profile without a writable cache.
      } finally {
        await rm(temp, { force: true }).catch(() => undefined)
      }
      return bytes
    }).finally(() => pending.delete(key))
    pending.set(key, job)
  }
  return { bytes: await job, etag: '"' + key + '"' }
}
