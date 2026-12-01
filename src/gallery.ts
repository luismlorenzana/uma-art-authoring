import { isLieutenantAlbum } from './ranker-album-data.js'
// Loopback-only gallery. Existing study files can still be opened through their private paths.
import { createServer } from 'node:http'
import { fork } from 'node:child_process'
import { createReadStream, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { authoring, platformContent } from '../paths.mjs'
import { join } from 'node:path'
import { enemyMirror } from './enemies.js'
import { mirror } from './lib.js'
import { fileForAsync, typeOf } from './gallery-lib.js'
import { artTypes, mediaFileAsync, universes, type Mounts } from './gallery-data.js'
import { bossAlbumRedirect } from './gallery-pages.js'
import { isArtCategory, supportsCategory } from './art-categories.js'

const mounts: Mounts = { work: authoring, art: mirror, enemy: enemyMirror, profiles: process.env.UMA_PROFILE_RELEASE_DIR ?? join(platformContent, 'release') }
const assets: Readonly<Record<string, string>> = {
  '/_gallery/style.css': fileURLToPath(new URL('./gallery.css', import.meta.url)),
  '/_gallery/combat-sprite-player.mjs': fileURLToPath(new URL('./combat-sprite-player.mjs', import.meta.url)),
  '/_gallery/gallery.mjs': fileURLToPath(new URL('./gallery.mjs', import.meta.url)),
  '/_gallery/portrait-pixels.mjs': fileURLToPath(new URL('../albums/portrait-pixels.mjs', import.meta.url)),
}
const oldLists = new Map<string, string>([['/index.html', '/']])
for (const { slug } of universes) {
  for (const [type, { folder }] of Object.entries(artTypes)) {
    if (isLieutenantAlbum(type)) continue
    const base = '/' + [slug, ...(type === 'characters' ? [] : folder)].join('/')
    for (const tail of ['cast', 'cast/', 'cast/review.html', 'approved/review.html']) {
      oldLists.set(base + '/' + tail, `/gallery/${slug}/${type}`)
    }
  }
}
const port = Number(process.env.PORT ?? 4323)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid gallery port.')

type RenderResult = string | null | undefined
const pending = new Map<string, Promise<RenderResult>>()

async function renderPage(pathname: string, query: string): Promise<RenderResult> {
  const key = pathname + '?' + query
  const existing = pending.get(key)
  if (existing) return existing
  if (pending.size >= 4) return undefined
  const result = new Promise<RenderResult>(resolve => {
    const worker = fork(fileURLToPath(new URL('./gallery-worker.mjs', import.meta.url)), { windowsHide: true })
    const timeout = setTimeout(() => {
      worker.kill()
      resolve(undefined)
    }, 90_000)
    worker.once('close', () => {
      clearTimeout(timeout)
      resolve(undefined)
    })
    worker.once('error', error => {
      console.error('Gallery renderer stopped.', error)
      clearTimeout(timeout)
      resolve(undefined)
    })
    worker.once('message', ({ page }: { page: RenderResult }) => {
      clearTimeout(timeout)
      resolve(page)
      if (worker.connected) worker.disconnect()
    })
    worker.send({ mounts, pathname, query })
  })
  pending.set(key, result)
  try {
    return await result
  } finally {
    pending.delete(key)
  }
}

createServer(async (req, res) => {
  function send(status: number, type: string, body: string) {
    if (res.destroyed) return
    res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    res.end(req.method === 'HEAD' ? undefined : body)
  }
  function serve(file: string) {
    if (res.destroyed) return
    if (req.method === 'HEAD') return send(200, typeOf(file), '')
    const stream = createReadStream(file)
    res.once('close', () => stream.destroy())
    stream.once('open', () => {
      res.writeHead(200, { 'Content-Type': typeOf(file), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
      stream.pipe(res)
    })
    stream.once('error', () => {
      if (!res.headersSent) send(404, 'text/plain; charset=utf-8', 'Not found')
      else res.destroy()
    })
  }
  if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) {
    return send(403, 'text/plain; charset=utf-8', 'Use the local gallery URL')
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain; charset=utf-8', 'Read only')

  try {
    const { pathname, searchParams } = new URL(req.url ?? '/', `http://127.0.0.1:${port}`)
    const previous = /^\/gallery\/farm-life\/([^/]+)(?:\/([^/]+))?\/?$/.exec(pathname)
    if (previous && isArtCategory(previous[1]) && supportsCategory('farm-life', previous[1])) {
      const target = '/gallery/farm-life/characters' + (previous[2] ? '/' + previous[2] + '?view=' + previous[1] : '')
      res.writeHead(302, { Location: target, 'Cache-Control': 'no-store' })
      return res.end()
    }
    // Quest's approved comparison has outfit anchors used by its existing review links.
    if (pathname === '/high-fantasy/approved/review.html') {
      const review = await fileForAsync(authoring, pathname)
      if (review) return serve(review)
    }
    const next = bossAlbumRedirect(pathname) ?? oldLists.get(pathname)
    if (next) {
      const query = searchParams.toString()
      res.writeHead(302, { Location: next + (query ? '?' + query : ''), 'Cache-Control': 'no-store' })
      return res.end()
    }
    if (Object.hasOwn(assets, pathname)) {
      const file = assets[pathname]!
      return send(200, typeOf(file), req.method === 'HEAD' ? '' : readFileSync(file, 'utf8'))
    }
    if (pathname.startsWith('/_gallery/media/')) {
      const [, , , mount, ...parts] = pathname.split('/').map(decodeURIComponent)
      const root = mount && Object.hasOwn(mounts, mount) ? mounts[mount as keyof Mounts] : undefined
      const file = root ? await mediaFileAsync(root, parts) : null
      return file ? serve(file) : send(404, 'text/plain; charset=utf-8', 'Image not found')
    }
    if (pathname === '/' || pathname.startsWith('/gallery/') || /^\/(?:character-art|enemy-art)(?:\/|$)/.test(pathname)) {
      const page = await renderPage(pathname, searchParams.toString())
      if (page === undefined) {
        return send(503, 'text/plain; charset=utf-8', 'The art drive is taking longer than expected. Reload this page to retry.')
      }
      if (page !== null) {
        res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self'; object-src 'none'; frame-ancestors 'none'")
        return send(200, 'text/html; charset=utf-8', page)
      }
    }
    const local = await fileForAsync(authoring, pathname)
    return local ? serve(local) : send(404, 'text/plain; charset=utf-8', 'Not found')
  } catch {
    return send(400, 'text/plain; charset=utf-8', 'The page could not be loaded')
  }
}).listen(port, '127.0.0.1', () => console.log(`Art Gallery: http://127.0.0.1:${port}`))
