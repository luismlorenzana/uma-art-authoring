import { farmNightPortraitKey, farmNightWardrobes, retiredPajamaOutfit } from './farm-night-art.mjs'
import { retiredFarmAlbumOutfit } from './farm-base-art.mjs'

/** Farm review workload, independent of the runtime's shared expression library. */
export const farmExpressions = ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'angry', 'worried', 'determined', 'pouting', 'shy', 'tender', 'flustered', 'loving', 'tearful-joy'] as const
export const standardExpressionReviews: Readonly<Record<string, readonly string[]>> = {
  spring: farmExpressions, summer: farmExpressions, fall: farmExpressions, winter: farmExpressions,
  'farm-work': ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'determined', 'shy', 'tender', 'loving', 'tearful-joy'],
  'garden-party': ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'determined', 'shy', 'tender', 'flustered', 'loving'],
  wedding: ['neutral', 'happy', 'laughing', 'tender', 'loving', 'tearful-joy'],
  swimsuit: ['neutral', 'happy', 'laughing', 'tender', 'loving'],
}
const legacyNightReviews = {
  'wedding-night': ['neutral', 'shy', 'flustered', 'tender', 'loving'],
  'pajamas-playful': ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'tender', 'loving', 'tearful-joy'],
} as const
export const additionalFarmLooks = Object.values(farmNightWardrobes).flatMap(({ prefix, slots }) => slots.map(slot => `${prefix}-${slot}`))
export interface ReviewOutput { expression: string; ownerApproved?: boolean }
export interface ReviewBase { outfit: string; neutralOwnerApproved?: boolean; outputs?: ReviewOutput[] }
export interface ReviewManifest { outfits: string[]; assets?: ReviewBase[]; faces?: { expression: string }[] }
export type SceneRequirements = Record<string, string[]>
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const unique = (values: readonly string[]) => [...new Set(values)]
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
function strings(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.some(v => typeof v !== 'string' || !slug.test(v))) throw Error(`${label} must be an array of expression/outfit IDs`)
  return unique(value as string[])
}
/** Start from the approved full-body looks in one selected character study. */
export function readFarmWardrobeOutfits(value: unknown, folderCategory?: string): string[] {
  if (!object(value) || !Array.isArray(value.fullBodyAssets)) throw Error('Expected a selected wardrobe manifest with fullBodyAssets')
  if (value.category !== undefined && typeof value.category !== 'string') throw Error('Invalid Farm wardrobe category')
  const category = value.category === 'standard' ? undefined : value.category ?? folderCategory
  if (folderCategory && category !== folderCategory) throw Error('Farm wardrobe category disagrees with its folder')
  if (category !== undefined && !Object.hasOwn(farmNightWardrobes, category)) throw Error('Expected a standard, pajama, or wedding anniversary wardrobe')
  const outfits = new Set<string>()
  for (const asset of value.fullBodyAssets as unknown[]) {
    if (!object(asset)) throw Error('Invalid Farm wardrobe record')
    if (asset.ownerApproved !== true && (!object(asset.approval) || asset.approval.status !== 'approved')) continue
    if (retiredPajamaOutfit(asset.outfit)) continue
    if (category === undefined && (asset.outfit === 'pajamas-playful' || asset.outfit === 'wedding-night')) continue
    if (category === undefined && retiredFarmAlbumOutfit(asset.outfit)) continue
    const outfit = category === undefined
      ? typeof asset.outfit === 'string' && Object.hasOwn(standardExpressionReviews, asset.outfit) ? asset.outfit : undefined
      : farmNightPortraitKey(category, asset)
    if (!outfit) throw Error('An approved Farm wardrobe record has no recognizable outfit key or numbered slot')
    if (retiredPajamaOutfit(outfit)) continue
    if (outfits.has(outfit)) throw Error('More than one approved wardrobe record for ' + outfit)
    outfits.add(outfit)
  }
  return [...outfits]
}

export function readSceneRequirements(value: unknown): SceneRequirements {
  if (!object(value)) throw Error('Scene requirements must map outfit keys to expression IDs')
  return Object.fromEntries(Object.entries(value).map(([key, expressions]) => {
    if (!slug.test(key)) throw Error(`Invalid outfit key: ${key}`)
    return [key, strings(expressions, key)]
  }))
}
export function readReviewManifest(value: unknown): ReviewManifest {
  if (!object(value)) throw Error('Expected a portrait manifest')
  const outfits = strings(value.outfits, 'outfits')
  const assets = value.assets === undefined ? [] : value.assets
  const faces = value.faces === undefined ? [] : value.faces
  if (!Array.isArray(assets) || !Array.isArray(faces)) throw Error('assets and faces must be arrays')
  const parsed = assets.map((base): ReviewBase => {
    if (!object(base) || typeof base.outfit !== 'string' || !outfits.includes(base.outfit)) throw Error('Every base must name a selected outfit')
    const outputs = base.outputs === undefined ? [] : base.outputs
    if (!Array.isArray(outputs)) throw Error('Base outputs must be an array')
    const mapped = outputs.map((output): ReviewOutput => {
      if (!object(output) || typeof output.expression !== 'string' || !slug.test(output.expression) || output.expression === 'neutral') throw Error('Each output must name a non-neutral expression')
      return { expression: output.expression, ownerApproved: output.ownerApproved === true }
    })
    if (new Set(mapped.map(o => o.expression)).size !== mapped.length) throw Error(`Repeated expression in ${base.outfit}`)
    return { outfit: base.outfit, neutralOwnerApproved: base.neutralOwnerApproved === true, outputs: mapped }
  })
  if (new Set(parsed.map(a => a.outfit)).size !== parsed.length) throw Error('More than one base for an outfit; plan one character at a time')
  return { outfits, assets: parsed, faces: faces.map(face => {
    if (!object(face) || typeof face.expression !== 'string' || !slug.test(face.expression)) throw Error('Every face needs an expression ID')
    return { expression: face.expression }
  }) }
}
function minimum(outfit: string, scenes: SceneRequirements, hasLegacyWeddingNight: boolean): readonly string[] {
  const standard = Object.hasOwn(standardExpressionReviews, outfit) ? standardExpressionReviews[outfit] : undefined
  if (standard) return standard
  if (outfit === 'pajamas-playful' || outfit === 'pajamas-1') return legacyNightReviews['pajamas-playful']
  if (outfit === 'wedding-night' || (outfit === 'wedding-anniversary-1' && !hasLegacyWeddingNight)) return legacyNightReviews['wedding-night']
  if (/^pajamas-(?:[2-9]|10)$/.test(outfit) || /^wedding-anniversary-[1-5]$/.test(outfit)) return ['neutral', 'tender', 'loving']
  if (Object.hasOwn(scenes, outfit) && scenes[outfit]?.some(e => e !== 'neutral')) return ['neutral']
  throw Error(`No scene review requirements for ${outfit}; supply an explicit outfit mapping`)
}
/** Never removes approvals or changes the input. A plan grants no approval and performs no pixel verification. */
export function planFarmExpressions(manifest: ReviewManifest, scenes: SceneRequirements = {}) {
  for (const key of Object.keys(scenes)) if (!retiredFarmAlbumOutfit(key) && !manifest.outfits.includes(key)) throw Error(`Scene requirements name an unselected outfit: ${key}`)
  const faces = new Set((manifest.faces ?? []).map(f => f.expression))
  const hasLegacyWeddingNight = manifest.outfits.includes('wedding-night')
  const rows = manifest.outfits.filter(outfit => !retiredPajamaOutfit(outfit) && !retiredFarmAlbumOutfit(outfit)).map(outfit => {
    const base = manifest.assets?.find(a => a.outfit === outfit)
    const outputs = base?.outputs ?? []
    const declaredApproved = unique([...(base?.neutralOwnerApproved ? ['neutral'] : []), ...outputs.filter(o => o.ownerApproved).map(o => o.expression)])
    const minimumExpressions = unique([...minimum(outfit, scenes, hasLegacyWeddingNight), ...(scenes[outfit] ?? [])])
    const expressions = unique([...minimumExpressions, ...declaredApproved])
    const recorded = new Set([...(base ? ['neutral'] : []), ...outputs.map(o => o.expression)])
    return { outfit, minimumExpressions, expressions, carriedForwardAdditional: declaredApproved.filter(e => !minimumExpressions.includes(e)),
      missingCompositions: expressions.filter(e => !recorded.has(e)), pendingOwnerApproval: expressions.filter(e => !declaredApproved.includes(e)),
      missingSharedFaces: expressions.filter(e => e !== 'neutral' && !faces.has(e)) }
  })
  return { schemaVersion: 1, kind: 'farm-expression-review-plan', approvalGranted: false, pixelVerificationPerformed: false,
    source: 'uma-farm/docs/design/her-look.md#minimum-facial-expressions-by-outfit',
    minimumReviews: rows.reduce((n, row) => n + row.minimumExpressions.length, 0),
    plannedReviews: rows.reduce((n, row) => n + row.expressions.length, 0),
    carriedForwardAdditional: rows.reduce((n, row) => n + row.carriedForwardAdditional.length, 0),
    requiredSharedExpressions: unique(rows.flatMap(row => row.expressions.filter(e => e !== 'neutral'))), rows }
}
