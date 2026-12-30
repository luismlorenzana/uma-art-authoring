import {retiredRoute} from './retired-album-media.js'
import {localComponents,readComponent} from './album-components.js'
import { localAlbums, readRevision } from './album-registry.js'
// Loopback-only gallery. Existing study files can still be opened through their private paths.
import { createServer } from 'node:http'
import { fork } from 'node:child_process'
import { createReadStream, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { authoring, content, platformContent } from '../paths.mjs'
import { join } from 'node:path'
import { enemyMirror, mirror } from './lib.js'
import { fileForAsync, relocatedReviewRedirect, typeOf } from './gallery-lib.js'
import { artTypes, mediaFileAsync, universes, type Mounts } from './gallery-data.js'
import { farmPajamaImage, farmPajamaMediaPath } from './farm-pajama-style.js'
import { galleryProfile } from './gallery-profile.js'
import { publishedMedia } from './gallery-published-media.js'
import { configureGalleryDocuments } from './gallery-documents.js'
import { isArtCategory, supportsCategory } from './art-categories.js'

const mounts: Mounts = { work: authoring, art: mirror, enemy: enemyMirror,
  farmSpring: join(content, 'reference-cache', 'farm-spring'),
  canonRoster: join(platformContent, 'authoring/neutral-roster/editions-v2.json') }
const assets: Readonly<Record<string, string>> = {
  '/_gallery/style.css': fileURLToPath(new URL('./gallery.css', import.meta.url)),
  '/_gallery/gallery.mjs': fileURLToPath(new URL('./gallery.mjs', import.meta.url)),
}
const oldLists = new Map<string, string>([['/index.html', '/'], ['/gallery/franchise-tiers', '/character-art'],
  ['/gallery/franchise-tiers/', '/character-art']])
for (const { slug } of universes) {
  for (const [type, { folder }] of Object.entries(artTypes)) {
    const base = '/' + [slug, ...(type === 'characters' ? [] : folder)].join('/')
    for (const tail of ['cast', 'cast/', 'cast/review.html', 'approved/review.html']) {
      oldLists.set(base + '/' + tail, `/gallery/${slug}/${type}`)
    }
  }
}
const port = Number(process.env.PORT ?? 4323)
configureGalleryDocuments(fileURLToPath(new URL('../.cache/gallery-documents/', import.meta.url)))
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
    if (retiredRoute(pathname, searchParams)) return send(410, 'text/plain; charset=utf-8', 'This collection has been retired.')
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
    const next = oldLists.get(pathname)
    if (next) {
      const query = searchParams.toString()
      res.writeHead(302, { Location: next + (query ? '?' + query : ''), 'Cache-Control': 'no-store' })
      return res.end()
    }
    if (Object.hasOwn(assets, pathname)) {
      const file = assets[pathname]!
      return send(200, typeOf(file), req.method === 'HEAD' ? '' : readFileSync(file, 'utf8'))
    }
    if (pathname === farmPajamaMediaPath + 'base.png' || pathname === farmPajamaMediaPath + 'splash.png') {
      const kind = pathname.endsWith('/base.png') ? 'base' : 'splash'
      const file = await farmPajamaImage(authoring, kind)
      return file ? serve(file) : send(404, 'text/plain; charset=utf-8', 'Image not found')
    }
    const canonical = pathname.startsWith('/_gallery/album/')
    const published = pathname.startsWith('/_gallery/published/')
    if (canonical || published || pathname.startsWith('/_gallery/media/')) {
      const [, , , mount, ...parts] = pathname.split('/').map(decodeURIComponent)
      const root = mount && Object.hasOwn(mounts, mount) ? mounts[mount as keyof Mounts] : undefined
      const revision = canonical && localAlbums(mounts.art)?.keys.get(pathname.slice('/_gallery/album/'.length))
      const component = canonical && !revision && localComponents(mounts.art)?.keys.get(pathname.slice('/_gallery/album/'.length))
      const file = canonical ? revision ? await readRevision(mounts.work, revision)
        : component && await readComponent(mounts.work,component)
        : published ? await publishedMedia(mounts, pathname.slice('/_gallery/published/'.length))
        : root ? await mediaFileAsync(root, parts) : null
      if (!file) return send(404, 'text/plain; charset=utf-8', 'Image not found')
      if (searchParams.get('profile') === '1' && (published || (canonical && revision && revision.form === 'base') || (mount === 'work' &&
          ['uma-farm', 'uma-cyberpunk', 'farm-life', 'cyberpunk'].some(world => world === parts[0])))) {
        try {
          const { bytes, etag } = await galleryProfile(file)
          const headers = { 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-cache', 'X-Content-Type-Options': 'nosniff', ETag: etag }
          const unchanged = req.headers['if-none-match'] === etag
          res.writeHead(unchanged ? 304 : 200, headers)
          return res.end(unchanged || req.method === 'HEAD' ? undefined : bytes)
        } catch { /* Keep the source image available while a derivative cannot be generated. */ }
      }
      return serve(file)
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
    const movedReview = await relocatedReviewRedirect(authoring, pathname)
    if (movedReview) {
      const query = searchParams.toString()
      res.writeHead(302, { Location: movedReview + (query ? '?' + query : ''), 'Cache-Control': 'no-store' })
      return res.end()
    }
    const local = await fileForAsync(authoring, pathname)
    return local ? serve(local) : send(404, 'text/plain; charset=utf-8', 'Not found')
  } catch {
    return send(400, 'text/plain; charset=utf-8', 'The page could not be loaded')
  }
}).listen(port, '127.0.0.1', () => console.log(`Art Gallery: http://127.0.0.1:${port}`))
