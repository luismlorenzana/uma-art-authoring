import { readFileSync, lstatSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { AlbumComponents } from './album-components.js'
import { baseArtGroups } from './base-art-groups.mjs'
import type { Entry } from './gallery-data.js'
import { galleryDocument } from './gallery-documents.js'
import { contained, realFile, workFileURL } from './gallery-lib.js'
import { pngSize, sha256 } from './lib.js'

import { faceEmoteExpressions } from './spring-emotes.js'
export {faceEmoteExpressions}

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const title = (key: string) => key.replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

function expressionIndex(work: string, folder: string, kind: string, entry: Entry) {
  if (!contained(work, folder)) return
  const index = realFile(work, join(folder, 'index.json'))
  if (!index) return
  try {
    const manifest = record(galleryDocument(index))
    if (manifest.schemaVersion === 1 && manifest.kind === kind && manifest.actorId === (entry.identity ?? entry.id)) return manifest
  } catch { return undefined }
}

function approvedCrop(work: string, folder: string, expression: string, value: unknown, catalog?: AlbumComponents) {
  const crop = record(value), approval = record(crop.approval)
  if (!slug.test(expression) || typeof crop.version !== 'string' || !/^v\d{3,}$/.test(crop.version) ||
      approval.status !== 'approved' || approval.by !== 'owner' ||
      typeof approval.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(approval.sha256)) return

  const file = join(folder, crop.version, expression + '.png')
  // An indexed revision is rehashed on delivery. A changed active pin must use the live reader.
  if (catalog) {
    const key = '/_gallery/media/work/'+relative(work,file).split(sep).map(encodeURIComponent).join('/')
    const selected = catalog.sources.get(key)
    if (selected?.section==='expression' && selected.sha256===approval.sha256 &&
        selected.expression===expression && selected.original===key) {
      const stat = lstatSync(file,{throwIfNoEntry:false})
      if (!stat?.isFile() || stat.size!==selected.bytes) return
      const [width,height]=selected.dimensions
      return { url:key, label:title(expression),expression,width,height }
    }
  }
  const actual = realFile(work, file)
  const url = actual && workFileURL(work, actual, true)
  if (!actual || !url) return
  try {
    const bytes = readFileSync(actual)
    const size = pngSize(bytes)
    if (!size?.width || !size.height || sha256(bytes) !== approval.sha256) return
    return { url, label: title(expression), expression, ...size }
  } catch { return undefined }
}

/** Select the actor's exact approved square emotes in the standard expression order. */
export function approvedFaceEmotes(work: string, entry: Entry,catalog?: AlbumComponents) {
  const folder = join(entry.folder, 'dialogue-portraits', 'emotes')
  const emotes = record(expressionIndex(work, folder, 'face-emotes', entry)?.emotes)
  return faceEmoteExpressions.flatMap(expression => {
    const approved = approvedCrop(work, folder, expression, emotes[expression],catalog)
    if (catalog && !catalog.sources.has(approved?.url ?? '')) return []
    return approved && approved.width === approved.height ? [approved] : []
  })
}
