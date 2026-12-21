
import { join } from 'node:path'
import { galleryDocument } from './gallery-documents.js'
import { mediaFile, type Mounts, type Work } from './gallery-data.js'
import { realFile } from './gallery-lib.js'

export const sharedEnemySections = {
  'base-art': { label: 'Base Art', field: 'fullBodyAssets' },
  expressions: { label: 'Expressions', field: 'assets' },
  'splash-art': { label: 'Splash Art', field: 'assets' },
  sprites: { label: 'Sprites', field: 'fullBodyAssets' },
} as const
export type SharedEnemySection = keyof typeof sharedEnemySections
export const sharedEnemySlotId = /^[a-z0-9][a-z0-9-]*\.(outer|inner)\.(queen|herald-[1-3]|lieutenant-[1-5])$/
type Row = Record<string, unknown>
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const text = (value: unknown) => typeof value === 'string' ? value : ''
function document(path: string | null) {
  try { return path ? row(galleryDocument(path)) : {} } catch { return {} }
}

export function sharedEnemyIndex(work: string, world: string) {
  const index = document(realFile(work, join(work, world, 'enemies/authoring/index.json')))
  if (index.kind !== 'enemy-authoring-albums' || index.schemaVersion !== 1) return null
  const courts = rows(index.courts).map(item => ({ system: text(item.system), home: text(item.home) }))
  const slots = rows(index.slots).filter(slot => sharedEnemySlotId.test(text(slot.id))).map(slot => ({
    id: text(slot.id), system: text(slot.system), position: text(slot.position), variant: text(slot.variant),
    rank: text(slot.rank), number: Number(slot.number), act: text(slot.act), reserved: slot.reserved === true,
    party: typeof slot.party === 'number' ? slot.party : undefined, pair: text(slot.pair),
  }))
  return { courts, slots }
}

export function sharedEnemyArt(mounts: Mounts, world: string, id: string, section: SharedEnemySection): Work[] {
  const parts = [world, 'enemies', 'authoring', id, section]
  const home = join(mounts.work, ...parts), active = document(realFile(mounts.work, join(home, 'active-study.json')))
  const version = text(active.activeVersion)
  if (!/^v\d+$/.test(version)) return []
  const manifest = document(realFile(mounts.work, join(home, version, 'manifest.json')))
  return rows(manifest[sharedEnemySections[section].field]).flatMap(asset => {
    const file = text(asset.image).split('/')
    const target = [...parts, version, ...file]
    if (!text(asset.image) || !mediaFile(mounts.work, target)) return []
    const approved = row(asset.approval)
    return [{ label: text(asset.title) || text(asset.id) || sharedEnemySections[section].label,
      status: approved.status === 'approved' && approved.by === 'owner' ? 'Approved' : 'In progress',
      url: '/_gallery/media/work/' + target.map(encodeURIComponent).join('/') }]
  })
}

export function sharedEnemySource(mounts: Mounts, game: string, slot: string) {
  const plan = mounts.rankerPlan ? document(mounts.rankerPlan) : {}
  const shared = row(plan.enemyAuthoring), id = text(row(row(shared.picks)[game])[slot])
  if (!id) return null
  const candidate = rows(shared.candidates).find(candidate => candidate.id === id)
  return { id, name: text(candidate?.name) || id, art: text(candidate?.art), face: text(candidate?.face), release: text(plan.release) }
}
