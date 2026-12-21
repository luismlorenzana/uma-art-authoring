// Owner-operated local process. Agent tests use invented files only.
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { dirname, join, resolve } from 'node:path'
import type { AddressInfo } from 'node:net'
import { FARM_PRIVATE_ALBUM, FARM_PRIVATE_ALBUM_CSS, FARM_PRIVATE_ALBUM_JS } from './farm-private-album-page.js'
import { FARM_PRIVATE_COLLECTION, FARM_PRIVATE_UNIVERSE } from './farm-private-seed.js'
import { pngSize } from './lib.js'
import { containedFile, digest, fail, inside, jsonFile, list, normalSourceFile, parsePrivatePlan, physicalDestination, row, type PrivateArtAsset } from './private-art.js'

const MAX_PNG = 16 * 1024 * 1024
interface Approval { slot: string; sourceSha256: string; sha256: string; ownerApproved: true; approvedOn: string }

async function requestPng(req: IncomingMessage): Promise<Buffer> {
  const length = Number(req.headers['content-length'])
  if (req.headers['content-type'] !== 'image/png' || !Number.isSafeInteger(length) || length < 1 || length > MAX_PNG) fail('INVALID_OWNER_PNG')
  const chunks: Buffer[] = []
  let bytes = 0
  for await (const chunk of req as AsyncIterable<Buffer>) {
    bytes += chunk.length
    if (bytes > length) fail('INVALID_OWNER_PNG')
    chunks.push(chunk)
  }
  if (bytes !== length) fail('INVALID_OWNER_PNG')
  return Buffer.concat(chunks, bytes)
}

function atomicWrite(path: string, bytes: string | Uint8Array): void {
  const pending = `${path}.${randomUUID()}.tmp`
  try {
    writeFileSync(pending, bytes, { flag: 'wx', mode: 0o600 })
    renameSync(pending, path)
  } finally {
    if (existsSync(pending)) unlinkSync(pending)
  }
}

export function createFarmPrivateAlbum(options: { seed: string; ownerRoot: string; repoRoot: string }) {
  const seed = realpathSync(options.seed), owner = realpathSync(options.ownerRoot), repo = realpathSync(options.repoRoot)
  if ([seed, repo].some(root => inside(root, owner) || inside(owner, root))) fail('OWNER_ROOT_NOT_ISOLATED')
  const plan = parsePrivatePlan(jsonFile(normalSourceFile(seed, 'plan.json')))
  if (plan.universe !== FARM_PRIVATE_UNIVERSE || plan.collection !== FARM_PRIVATE_COLLECTION
    || plan.assets.some(asset => asset.kind !== 'splash')) fail('EXPECTED_FARM_SPLASH_SEED')
  const bySlot = new Map(plan.assets.map(asset => [asset.slot, asset]))
  const labels = new Map(existsSync(join(seed, 'labels.json')) ? list(jsonFile(normalSourceFile(seed, 'labels.json'))).map(value => {
    const label = row(value)
    return [label.slot, label]
  }) : [])
  const items = plan.assets.map(asset => {
    const label = labels.get(asset.slot)
    return { slot: asset.slot, id: asset.id, width: asset.width, height: asset.height, privateFile: asset.privateFile,
      title: typeof label?.title === 'string' ? label.title : asset.id, character: typeof label?.character === 'string' ? label.character : asset.actorId }
  })
  function ownerPath(path: string): string {
    const expected = resolve(owner, path), actual = physicalDestination(expected)
    if (expected !== actual || !inside(owner, actual) || actual === owner) fail('OWNER_PATH_NOT_ALLOWED')
    return actual
  }
  function approvals(): Approval[] {
    const path = ownerPath('approvals.json')
    if (!existsSync(path)) return []
    const value = row(jsonFile(path))
    if (value.schemaVersion !== 1) fail('INVALID_OWNER_APPROVALS')
    return list(value.assets).map(item => row(item) as unknown as Approval)
  }
  function matches(asset: PrivateArtAsset, bytes: Buffer): boolean {
    const size = pngSize(bytes)
    return size?.width === asset.width && size.height === asset.height
  }
  function candidate(asset: PrivateArtAsset): { bytes: Buffer | null; invalid: boolean } {
    const path = ownerPath(asset.privateFile)
    if (!existsSync(path)) return { bytes: null, invalid: false }
    const file = containedFile(owner, asset.privateFile)
    if (statSync(file).size > MAX_PNG) return { bytes: null, invalid: true }
    const bytes = readFileSync(file)
    return matches(asset, bytes) ? { bytes, invalid: false } : { bytes: null, invalid: true }
  }
  function source(asset: PrivateArtAsset): Buffer {
    const bytes = readFileSync(normalSourceFile(seed, asset.sourceFile))
    if (digest(bytes) !== asset.sourceSha256) fail('NORMAL_SOURCE_CHANGED')
    return bytes
  }
  const send = (res: ServerResponse, code: number, type: string, body: string | Buffer) => {
    res.writeHead(code, { 'Content-Type': type })
    res.end(body)
  }
  const json = (res: ServerResponse, value: unknown) => send(res, 200, 'application/json', JSON.stringify(value))
  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    const { port } = server.address() as AddressInfo
    const host = `127.0.0.1:${port}`, origin = `http://${host}`
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    if (req.headers.host !== host || (req.headers['sec-fetch-site'] && !['none', 'same-origin'].includes(req.headers['sec-fetch-site']))
      || (req.method === 'POST' && req.headers.origin !== origin)) { res.writeHead(403).end(); return }
    const path = new URL(req.url ?? '/', origin).pathname
    if (req.method === 'GET') {
      if (path === '/') return send(res, 200, 'text/html; charset=utf-8', FARM_PRIVATE_ALBUM)
      if (path === '/style.css') return send(res, 200, 'text/css', FARM_PRIVATE_ALBUM_CSS)
      if (path === '/album.js') return send(res, 200, 'text/javascript', FARM_PRIVATE_ALBUM_JS)
      if (path === '/items') return json(res, items)
    }
    const route = /^\/(source|variant|state|import|approve)\/([a-f0-9]{64})$/.exec(path)
    const asset = route && bySlot.get(route[2]!)
    if (!asset) { res.writeHead(404).end(); return }
    if (req.method === 'GET' && route[1] === 'source') return send(res, 200, 'image/webp', source(asset))
    if (req.method === 'GET' && route[1] === 'variant') {
      const { bytes } = candidate(asset)
      if (!bytes) { res.writeHead(404).end(); return }
      return send(res, 200, 'image/png', bytes)
    }
    if (req.method === 'GET' && route[1] === 'state') {
      const { bytes, invalid } = candidate(asset)
      return json(res, { present: !!bytes, invalid, approved: !!bytes && approvals().some(record => record.slot === asset.slot
        && record.ownerApproved && record.sourceSha256 === asset.sourceSha256 && record.sha256 === digest(bytes)) })
    }
    if (req.method === 'POST' && route[1] === 'import') {
      const bytes = await requestPng(req)
      if (!matches(asset, bytes)) fail('INVALID_OWNER_PNG')
      const target = ownerPath(asset.privateFile)
      mkdirSync(dirname(target), { recursive: true, mode: 0o700 })
      atomicWrite(ownerPath(asset.privateFile), bytes)
      return json(res, { imported: true })
    }
    if (req.method === 'POST' && route[1] === 'approve') {
      source(asset)
      const { bytes } = candidate(asset)
      if (!bytes) fail('INVALID_OWNER_PNG')
      const records = approvals().filter(record => record.slot !== asset.slot)
      records.push({ slot: asset.slot, sourceSha256: asset.sourceSha256, sha256: digest(bytes), ownerApproved: true, approvedOn: new Date().toISOString().slice(0, 10) })
      atomicWrite(ownerPath('approvals.json'), JSON.stringify({ schemaVersion: 1, assets: records }, null, 2) + '\n')
      return json(res, { approved: true })
    }
    res.writeHead(404).end()
  }
  const server = createServer((req, res) => {
    void handle(req, res).catch(() => { if (!res.headersSent) res.writeHead(400); res.end() })
  })
  return server
}
