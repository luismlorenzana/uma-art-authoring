import { execFileSync } from 'node:child_process'

const request = Buffer.concat(await Array.fromAsync(process.stdin))
const { world, prefix, bucket, paths } = JSON.parse(request.toString('utf8'))
const scopes = {
  'uma-farm': ['art/universes/farm-life'],
  'uma-cyberpunk': ['art/universes/cyberpunk', 'enemy-art/cyberpunk'],
}
if (!Object.hasOwn(scopes, world) || !scopes[world].includes(prefix) || !/^[a-z0-9][a-z0-9._-]{1,220}[a-z0-9]$/.test(bucket)) {
  throw new Error('Invalid published art scope')
}
const leaf = '[a-z0-9][a-z0-9-]*\\.[a-f0-9]{16}\\.(?:png|webp)'
const legacy = new RegExp(`^(?:images|portraits/(?:bases|faces))/(${leaf})$`)
const canonical = new RegExp(`^character-art/${world}/(?:uma|human|elf|devil|angel)/(?:base-art|expressions|splash-art|sprites|duos|weapons|pajama-outfits|wedding-anniversary-outfits|pajama-splash|wedding-anniversary-splash)/images/(${leaf})$`)
const wanted = new Set(paths)
if ([...wanted].some(path => !legacy.test(path))) throw new Error('Invalid legacy art key')
const args = ['--configuration=default', '--project=uma-rpg', 'auth', 'print-access-token', '--quiet']
function authenticate() {
  const result = execFileSync(process.platform === 'win32' ? 'gcloud.cmd' : 'gcloud', args, {
    shell: process.platform === 'win32', encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
  if (!result || /\s/.test(result)) throw new Error('No Cloud Storage access token')
  return result
}
let token = authenticate()

async function get(path, query) {
  const url = `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(path)}?${query}`
  const read = credential => fetch(url, { headers: { Authorization: `Bearer ${credential}` }, signal: AbortSignal.timeout(45_000) })
  const firstToken = token
  let response = await read(firstToken)
  if (response.status === 401) {
    await response.body?.cancel()
    if (token === firstToken) token = authenticate()
    response = await read(token)
  }
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Published art check failed (HTTP ${response.status})`)
  return response.json()
}

const layout = await get(`character-art/${world}/source-layout.json`, 'alt=media')
const files = []
if (layout) {
  if (layout.schemaVersion !== 1 || layout.kind !== 'uma-art-source-layout' || layout.world !== world || !Array.isArray(layout.moves)) {
    throw new Error('Invalid published art source layout')
  }
  const selected = new Map()
  for (const move of layout.moves) {
    if (!move.from?.startsWith(prefix + '/')) continue
    const path = move.from.slice(prefix.length + 1)
    if (!wanted.has(path)) continue
    const name = legacy.exec(path)?.[1]
    if (!name || canonical.exec(move.to)?.[1] !== name || !/^[a-f0-9]{64}$/.test(move.sha256) ||
        name.split('.')[1] !== move.sha256.slice(0, 16) || !Number.isSafeInteger(move.bytes) || move.bytes < 1 || selected.has(path)) {
      throw new Error('Invalid relocated art entry')
    }
    selected.set(path, move)
  }
  const pending = [...selected]
  for (let offset = 0; offset < pending.length; offset += 24) {
    const batch = await Promise.all(pending.slice(offset, offset + 24).map(async ([path, move]) => {
      const item = await get(move.to, 'fields=name,size,md5Hash')
      if (!item || item.name !== move.to || Number(item.size) !== move.bytes || typeof item.md5Hash !== 'string') {
        throw new Error('Relocated art is missing or has different metadata')
      }
      return { path, bytes: Number(item.size), md5: item.md5Hash }
    }))
    files.push(...batch)
  }
}
console.log(JSON.stringify(files))
