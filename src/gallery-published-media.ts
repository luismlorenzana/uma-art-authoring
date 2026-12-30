import { localAlbums, readRevision } from './album-registry.js'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mediaFileAsync, universes, type Mounts } from './gallery-data.js'
import { baseCatalog, publishedPath } from './gallery-published.js'
import { platformReader } from './gallery-platform.mjs'
import { universeFolders } from './workspace-layout.mjs'
import { legacyAddress, rendition } from './album-selection.js'

const pending = new Map<string, Promise<string>>()
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

export async function publishedMedia(mounts: Mounts, path: string, reader = platformReader) {
  // Canonical local addresses never consult a historical mirror or a remote reader.
  if (path.startsWith('character-art/v2/')) {
    const member = localAlbums(mounts.art)?.keys.get(path)
    return member ? readRevision(mounts.work, member) : undefined
  }
  const [world, group, actor, section, file] = path.split('/')
  const universe = universes.find(u => universeFolders[u.slug] === world)
  if (!universe || !group || !actor || section !== 'base-art' || !file || !/^[a-f0-9]{64}\.png$/.test(file)) return
  const sha = file.slice(0, 64)
  if (!/^group-[1-5]$/.test(group) || !/^soul-[a-f0-9-]{36}$/.test(actor) ||
      publishedPath(world!, actor, group, sha) !== path) return
  const look = baseCatalog(mounts.art, universe.slug)?.albums[actor]?.find(item => item.path === path && item.sha256 === sha)
  if (!look) return
  const selected = localAlbums(mounts.art)?.actors.get(world+'_'+actor)
  if (selected) {
    // Saved board URLs are aliases for the pinned bytes only. Shared mirrors may have multiple roles.
    const revision = selected.find(item => item.form === 'base' && item.outputDigest === sha)
    if (revision) return readRevision(mounts.work,revision)
  }
  const dir = join(mounts.art, 'base-art', 'images')
  const target = join(dir, file)
  const current = pending.get(target)
  if (current) return current
  const job = (async () => {
    const address = look.outfit && legacyAddress(universeFolders[universe.slug], actor, look.outfit, 'base')
    if (address) {
      const key = rendition(address, sha).objectKey
      const local = await mediaFileAsync(mounts.art, key.split('/'))
      if (local && sha256(await readFile(local)) === sha) return local
    }
    const cached = await mediaFileAsync(mounts.art, ['base-art', 'images', file])
    if (cached && sha256(await readFile(cached)) === sha) return cached
    if (look.source) {
      const source = await mediaFileAsync(mounts.work, look.source.split('/'))
      if (source && sha256(await readFile(source)) === sha) return source
    }
    const get = await reader()
    const bytes = await get('character-art/' + path, true)
    if (sha256(bytes) !== sha) throw Error('Published Base Art digest mismatch')
    await mkdir(dir, { recursive: true })
    const temp = target + '.' + randomUUID() + '.tmp'
    try {
      await writeFile(temp, bytes)
      await rename(temp, target)
    } finally { await rm(temp, { force: true }) }
    return target
  })()
  pending.set(target, job)
  try { return await job } finally { pending.delete(target) }
}
