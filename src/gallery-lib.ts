import { realpath, realpathSync, statSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { content } from '../paths.mjs'
import { canonicalWorkspace, canonicalWorkspaceFile, relocatedRosterFile, rosterPathParts, workspaceFileParts } from './workspace-layout.mjs'

export function workFileURL(work: string, actual: string, media = false): string | null {
  if (ownerPrivatePath(actual)) return null
  try {
    const parts = rosterPathParts(content, work, actual)
    return parts ? (media ? '/_gallery/media/work/' : '/') + parts.map(encodeURIComponent).join('/') : null
  } catch { return null }
}

const TYPES: Readonly<Record<string, string>> = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8',
  md: 'text/plain; charset=utf-8', txt: 'text/plain; charset=utf-8', png: 'image/png', webp: 'image/webp', avif: 'image/avif', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml',
}
export const typeOf = (path: string): string => TYPES[path.slice(path.lastIndexOf('.') + 1).toLowerCase()] ?? 'application/octet-stream'

export function contained(base: string, file: string) {
  const path = relative(base, file)
  return Boolean(path) && !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
}

function requestParts(urlPath: string): string[] | null {
  let path: string
  try { path = decodeURIComponent(urlPath.split('?')[0]!.split('#')[0]!) } catch { return null }
  const parts = path.split('/').filter((p) => p !== '')
  if (parts.length === 0 || parts.some((p) => p === '..' || p.startsWith('.') || p.includes('\\') || p.includes(':'))) return null
  return parts
}

function fileTarget(base: string, urlPath: string): string | null {
  const parts = requestParts(urlPath)
  if (!parts || ownerPrivatePath(parts.join('/'))) return null
  const root = resolve(base), allowed = workspaceFileParts(root, parts)
  if (!allowed) return null
  const file = resolve(root, ...allowed)
  return contained(root, file) ? file : null
}

/** Redirect migrated review pages so their relative links resolve at the new album depth. */
export async function relocatedReviewRedirect(base: string, urlPath: string) {
  const parts = requestParts(urlPath)
  if (!parts || !parts.at(-1)?.endsWith('.html') || ownerPrivatePath(parts.join('/'))) return null
  const quest = parts[0] === 'high-fantasy' || parts[0] === 'uma-quest'
  const cyberpunk = parts[0] === 'cyberpunk' && parts[1] === 'enemies' ||
    parts[0] === 'uma-cyberpunk' && parts[1] === 'roster' && parts[2] === 'enemies'
  const mapped = workspaceFileParts(resolve(base), parts)
  const farmRole = parts[0] === 'farm-life' && parts[1] === 'enemies' ||
    parts[0] === 'uma-farm' && parts[1] === 'roster' && parts[2] === 'enemies'
  const oldAlbum = quest ? 'franchise-cast' : cyberpunk || farmRole ? 'guest-cast' : ''
  if (!mapped || parts.join('/') === mapped.join('/')) return null
  const knownDestination = mapped[1] === 'archive' || mapped[1] === 'work' ||
    (mapped[1] === 'roster' && parts[2] !== 'actors' && (mapped[2] === 'actors' || mapped[2] === oldAlbum))
  if (!knownDestination) return null
  const path = '/' + mapped.map(encodeURIComponent).join('/')
  return await fileForAsync(base, path) ? path : null
}

function allowedGalleryPath(base: string, file: string) {
  return !ownerPrivatePath(file) && !/^(?:cyberpunk|uma-cyberpunk[/\\](?:archive[/\\])?roster)(?:[/\\][^/\\]+)*[/\\]categories[/\\]weapons(?:[/\\]|$)/i.test(relative(base, file))
}

export function realFile(base: string, file: string): string | null {
  if (!allowedGalleryPath(base, file)) return null
  try {
    const actual = realpathSync(file), root = realpathSync(base)
    const inside = canonicalWorkspace(root)
      ? canonicalWorkspaceFile(resolve(base), resolve(file), root, actual)
      : contained(root, actual) ||
        (contained(resolve(base), resolve(file)) && relocatedRosterFile(content, base, file, actual, realpathSync(content)))
    return inside && allowedGalleryPath(root, actual) && statSync(actual).isFile() ? actual : null
  } catch { return null }
}

// Walk link metadata. The native Windows resolution opens a handle to every target image.
const resolveLinkPath = promisify(realpath)
export async function realFileAsync(base: string, file: string): Promise<string | null> {
  if (!allowedGalleryPath(base, file)) return null
  try {
    const [root, actual] = await Promise.all([resolveLinkPath(base), resolveLinkPath(file)])
    const inside = canonicalWorkspace(root)
      ? canonicalWorkspaceFile(resolve(base), resolve(file), root, actual)
      : contained(root, actual) ||
        (contained(resolve(base), resolve(file)) && relocatedRosterFile(content, base, file, actual, await resolveLinkPath(content)))
    return inside && allowedGalleryPath(root, actual) && (await stat(actual)).isFile() ? actual : null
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
