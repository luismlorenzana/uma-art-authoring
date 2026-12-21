import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parseArgs } from 'node:util'
import { authoring } from '../paths.mjs'
import { ownerPrivatePath } from '../src/owner-private-boundary.js'
import { profileFrame } from '../src/profile-frame.js'

const { values } = parseArgs({ options: {
  base: { type: 'string' }, sha256: { type: 'string' }, out: { type: 'string' },
  left: { type: 'string' }, top: { type: 'string' }, size: { type: 'string' },
} })
const { base, sha256, out, left, top, size } = values
if (!base || !sha256 || !out || left === undefined || top === undefined || size === undefined) {
  throw new Error('Provide --base, --sha256, --left, --top, --size and --out')
}
if (!/^(uma-farm|uma-cyberpunk|uma-quest)\/roster\/.+\.png$/.test(base) || ownerPrivatePath(base) ||
    base.includes('\\') || base.includes(':') || base.split('/').some(part => part === '.' || part === '..') ||
    !/^(uma-farm|uma-cyberpunk|uma-quest)\/work\/expressions\/profile-frames\/[a-z0-9-]+\/[a-z0-9-]+\/v\d{3,}$/.test(out)) {
  throw new Error('Use a canonical roster PNG and a new version under work/expressions/profile-frames')
}

if (![left, top, size].every(value => /^\d+$/.test(value))) throw new Error('Use whole pixel coordinates')
const bounds = { left: Number(left), top: Number(top), size: Number(size) }
const content = realpathSync(authoring)
const source = join(content, base)
if (relative(source, realpathSync(source))) throw new Error('Use the original roster PNG path')
const result = await profileFrame(readFileSync(source), sha256, bounds)
const parts = out.split('/')
let directory = content
for (const part of parts.slice(0, -1)) {
  directory = join(directory, part)
  if (!existsSync(directory)) mkdirSync(directory)
  if (relative(directory, realpathSync(directory))) throw new Error('The frame directory leaves its expected work path')
}
directory = join(directory, parts.at(-1)!)
mkdirSync(directory)
const file = out + '/frame.png'
const frame = { file, width: result.width, height: result.height, sha256: result.sha256 }
writeFileSync(join(directory, 'frame.png'), result.png, { flag: 'wx' })
writeFileSync(join(directory, 'frame.json'), JSON.stringify({
  schemaVersion: 1, kind: 'profile-frame', base: { file: base, sha256 }, bounds, frame,
}, null, 2) + '\n', { flag: 'wx' })
console.log(file)
