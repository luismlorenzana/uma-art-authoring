import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { baseArtGroups } from './base-art-groups.mjs'
import type { Entry, Universe } from './gallery-data.js'
import { galleryDocument } from './gallery-documents.js'
import { contained, realFile, workFileURL } from './gallery-lib.js'
import { pngSize, sha256 } from './lib.js'

export const faceEmoteExpressions = ['neutral', 'happy', 'worried', 'pouting', 'tender', 'flustered', 'loving',
  'determined', 'angry', 'relieved', 'thinking'] as const

const expressionOrder = {
  'Seasonal Outfits': ['neutral', 'happy', 'worried', 'pouting', 'tender'],
  'Date Outfits': ['neutral', 'flustered', 'tender', 'loving'],
  Combat: ['neutral', 'determined', 'angry', 'relieved', 'thinking'],
  'Other Base Art': ['neutral'],
} as const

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

function approvedCrop(work: string, folder: string, expression: string, value: unknown) {
  const crop = record(value), approval = record(crop.approval)
  if (!slug.test(expression) || typeof crop.version !== 'string' || !/^v\d{3,}$/.test(crop.version) ||
      approval.status !== 'approved' || approval.by !== 'owner' ||
      typeof approval.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(approval.sha256)) return

  const file = join(folder, crop.version, expression + '.png')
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
export function approvedFaceEmotes(work: string, entry: Entry) {
  const folder = join(entry.folder, 'dialogue-portraits', 'emotes')
  const emotes = record(expressionIndex(work, folder, 'face-emotes', entry)?.emotes)
  return faceEmoteExpressions.flatMap(expression => {
    const approved = approvedCrop(work, folder, expression, emotes[expression])
    return approved && approved.width === approved.height ? [approved] : []
  })
}

/** Group the approved outfit portraits kept in the local archive. */
export function profileCropGroups(work: string, universe: Universe['slug'], entry: Entry) {
  const folder = join(entry.folder, 'dialogue-portraits', 'profile-crops')
  const manifest = expressionIndex(work, folder, 'profile-crops', entry)
  if (!manifest) return []

  const outfits = Object.entries(record(manifest.outfits)).flatMap(([outfit, value]) => {
    if (!slug.test(outfit)) return []
    const selection = record(value)
    const crops = Object.entries(record(selection.crops)).flatMap(([expression, crop]) => {
      const approved = approvedCrop(work, join(folder, outfit), expression, crop)
      return approved ? [approved] : []
    })
    if (!crops.length) return []
    return [{ outfit, label: typeof selection.title === 'string' ? selection.title : title(outfit), crops,
      baseArtNumber: typeof selection.baseArtNumber === 'number' ? selection.baseArtNumber : undefined,
      baseArtGroup: typeof selection.baseArtGroup === 'string' ? selection.baseArtGroup : undefined }]
  })
  return baseArtGroups(universe, outfits).map(({ title, works }) => {
    const order: readonly string[] = expressionOrder[title as keyof typeof expressionOrder] ?? expressionOrder['Other Base Art']
    const position = (key: string) => order.includes(key) ? order.indexOf(key) : order.length
    return { title, outfits: works.map(outfit => ({ ...outfit, crops: outfit.crops.sort((a, b) =>
      position(a.expression) - position(b.expression) || a.label.localeCompare(b.label, 'en')) })) }
  })
}
