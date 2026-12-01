import { realpath, realpathSync, statSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import { ownerPrivatePath } from './owner-private-boundary.js'

const TYPES: Readonly<Record<string, string>> = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8',
  md: 'text/plain; charset=utf-8', txt: 'text/plain; charset=utf-8', png: 'image/png', webp: 'image/webp', avif: 'image/avif', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml',
}
export const typeOf = (path: string): string => TYPES[path.slice(path.lastIndexOf('.') + 1).toLowerCase()] ?? 'application/octet-stream'

export function contained(base: string, file: string) {
  const path = relative(base, file)
  return Boolean(path) && !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
}

function fileTarget(base: string, urlPath: string): string | null {
  let path: string
  try { path = decodeURIComponent(urlPath.split('?')[0]!.split('#')[0]!) } catch { return null }
  const parts = path.split('/').filter((p) => p !== '')
  if (parts.length === 0 || ownerPrivatePath(parts.join('/')) || parts.some((p) => p === '..' || p.startsWith('.') || p.includes('\\') || p.includes(':'))) return null
  const root = resolve(base), file = resolve(root, ...parts)
  return contained(root, file) ? file : null
}

function allowedGalleryPath(base: string, file: string) {
  return !ownerPrivatePath(file) && !/^cyberpunk(?:[/\\][^/\\]+)*[/\\]categories[/\\]weapons(?:[/\\]|$)/i.test(relative(base, file))
}

export function realFile(base: string, file: string): string | null {
  if (!allowedGalleryPath(base, file)) return null
  try {
    const actual = realpathSync(file), root = realpathSync(base)
    return allowedGalleryPath(root, actual) && contained(root, actual) && statSync(actual).isFile() ? actual : null
  } catch { return null }
}

// Walk link metadata. The native Windows resolution opens a handle to every target image.
const resolveLinkPath = promisify(realpath)
export async function realFileAsync(base: string, file: string): Promise<string | null> {
  if (!allowedGalleryPath(base, file)) return null
  try {
    const [root, actual] = await Promise.all([resolveLinkPath(base), resolveLinkPath(file)])
    return allowedGalleryPath(root, actual) && contained(root, actual) && (await stat(actual)).isFile() ? actual : null
  } catch { return null }
}

/** Resolve pages and study files under the private mount, excluding hidden paths and traversal. */
export function fileFor(base: string, urlPath: string): string | null {
  const file = fileTarget(base, urlPath)
  return file ? realFile(base, file) : null
}

export async function fileForAsync(base: string, urlPath: string): Promise<string | null> {
  const file = fileTarget(base, urlPath)
  return file ? realFileAsync(base, file) : null
}
