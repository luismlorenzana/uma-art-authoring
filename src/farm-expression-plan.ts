import { pajamaSlots, retiredPajamaOutfit } from './farm-night-art.mjs'

/** Farm review workload, independent of the runtime's shared expression library. */
export const farmExpressions = ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'angry', 'worried', 'determined', 'pouting', 'shy', 'tender', 'flustered', 'loving', 'tearful-joy', 'sleepy'] as const
const seasonal = farmExpressions.filter(e => e !== 'sleepy')
const auditedExpressions: readonly string[] = [...farmExpressions, 'crying', 'teasing', 'smug', 'embarrassed', 'startled', 'dreamy']
export const standardExpressionReviews: Readonly<Record<string, readonly string[]>> = {
  spring: seasonal, summer: seasonal, fall: seasonal, winter: seasonal,
  'farm-work': ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'worried', 'determined', 'shy', 'tender', 'loving', 'tearful-joy'],
  'garden-party': ['neutral', 'happy', 'laughing', 'thinking', 'shy', 'tender', 'loving'],
  kimono: ['neutral', 'happy', 'laughing', 'thinking', 'shy', 'tender', 'loving', 'tearful-joy'],
  dinner: ['neutral', 'happy', 'laughing', 'thinking', 'shy', 'tender', 'loving'],
  wedding: ['neutral', 'happy', 'tender', 'loving', 'tearful-joy'],
  swimsuit: ['neutral', 'happy', 'laughing', 'thinking', 'shy', 'tender', 'loving'],
}
const legacyNightReviews = {
  'wedding-night': ['neutral', 'shy', 'flustered', 'tender', 'loving', 'sleepy'],
  'pajamas-playful': ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'tender', 'loving', 'tearful-joy', 'sleepy'],
} as const
export const additionalFarmLooks = [...pajamaSlots.map(slot => `pajamas-${slot}`), ...Array.from({ length: 5 }, (_, i) => `wedding-anniversary-${i + 1}`)]
export interface ReviewOutput { expression: string; ownerApproved?: boolean }
export interface ReviewBase { outfit: string; neutralOwnerApproved?: boolean; outputs?: ReviewOutput[] }
export interface ReviewFace { expression: string; outfitScope?: string[] }
export interface ReviewManifest { outfits: string[]; assets?: ReviewBase[]; faces?: ReviewFace[] }
export type SceneRequirements = Record<string, string[]>
export interface ExpressionException {
  outfit: string
  requested: string
  shippedFace: string
  baselineFace: string
  cues: number
  milestoneCues: number
  sceneIds: string[]
  review: 'preserve' | 'same-mood'
}
export interface ActorExpressionExceptions {
  actor: string
  storyRelease: string
  entries: ExpressionException[]
}
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const unique = (values: readonly string[]) => [...new Set(values)]
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const expressionId = (value: unknown): value is string => typeof value === 'string' && auditedExpressions.includes(value)
const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
function strings(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.some(v => typeof v !== 'string' || !slug.test(v))) throw Error(`${label} must be an array of expression/outfit IDs`)
  return unique(value as string[])
}
export function readSceneRequirements(value: unknown): SceneRequirements {
  if (!object(value)) throw Error('Scene requirements must map outfit keys to expression IDs')
  return Object.fromEntries(Object.entries(value).map(([key, expressions]) => {
    if (!slug.test(key)) throw Error(`Invalid outfit key: ${key}`)
    return [key, strings(expressions, key)]
  }))
}
export function readActorExpressionExceptions(value: unknown, actor: string): ActorExpressionExceptions {
  if (!/^s?[1-9][0-9]*$/.test(actor)) throw Error('Use the stable Farm actor ID with --actor')
  if (!object(value) || value.schemaVersion !== 1 || value.kind !== 'farm-expression-exceptions' ||
      typeof value.storyRelease !== 'string' || !slug.test(value.storyRelease) || !object(value.actors)) {
    throw Error('Expected a versioned Farm expression exceptions report')
  }
  const rows = Object.hasOwn(value.actors, actor) ? value.actors[actor] : undefined
  if (!Array.isArray(rows)) throw Error(`No audited expression coverage for Farm actor ${actor}`)
  const entries = rows.map((row: unknown): ExpressionException => {
    if (!object(row)) throw Error('Malformed Farm expression exception row')
    const { outfit, requested, shippedFace, baselineFace, cues, milestoneCues, sceneIds, review } = row
    const baseline = typeof outfit === 'string' && Object.hasOwn(standardExpressionReviews, outfit)
      ? standardExpressionReviews[outfit] : undefined
    if (typeof outfit !== 'string' || !baseline || !expressionId(requested) || !expressionId(shippedFace) ||
        baseline.includes(shippedFace) || !expressionId(baselineFace) || !baseline.includes(baselineFace) ||
        !count(cues) || cues === 0 || !count(milestoneCues) || milestoneCues > cues ||
        !Array.isArray(sceneIds) || !sceneIds.length || sceneIds.some(id => typeof id !== 'string' || !id.trim()) ||
        (review !== 'preserve' && review !== 'same-mood')) throw Error('Malformed Farm expression exception row')
    return { outfit, requested, shippedFace, baselineFace, cues, milestoneCues, sceneIds, review }
  })
  if (new Set(entries.map(entry => `${entry.outfit}/${entry.requested}`)).size !== entries.length) {
    throw Error(`Repeated cue in the Farm expression exceptions for ${actor}`)
  }
  return { actor, storyRelease: value.storyRelease, entries }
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
    return { expression: face.expression, outfitScope: face.outfitScope === undefined ? undefined : strings(face.outfitScope, 'outfitScope') }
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
export function planFarmExpressions(manifest: ReviewManifest, scenes: SceneRequirements = {}, audited?: ActorExpressionExceptions) {
  for (const key of Object.keys(scenes)) if (!manifest.outfits.includes(key)) throw Error(`Scene requirements name an unselected outfit: ${key}`)
  const hasLegacyWeddingNight = manifest.outfits.includes('wedding-night')
  const rows = manifest.outfits.filter(outfit => !retiredPajamaOutfit(outfit)).map(outfit => {
    const base = manifest.assets?.find(a => a.outfit === outfit)
    const outputs = base?.outputs ?? []
    const declaredApproved = unique([...(base?.neutralOwnerApproved ? ['neutral'] : []), ...outputs.filter(o => o.ownerApproved).map(o => o.expression)])
    const exceptions = audited?.entries.filter(entry => entry.outfit === outfit) ?? []
    const minimumExpressions = unique([...minimum(outfit, scenes, hasLegacyWeddingNight), ...exceptions.map(entry => entry.shippedFace), ...(scenes[outfit] ?? [])])
    const expressions = unique([...minimumExpressions, ...declaredApproved])
    const recorded = new Set([...(base ? ['neutral'] : []), ...outputs.map(o => o.expression)])
    const faceMatches = expressions.filter(e => e !== 'neutral').map(expression => {
      const matching = (manifest.faces ?? []).filter(face => face.expression === expression)
      const scoped = matching.filter(face => face.outfitScope?.includes(outfit))
      const available = scoped.length ? scoped : matching.filter(face => face.outfitScope === undefined)
      return { expression, matches: available.length }
    })
    return { outfit, minimumExpressions, expressions, declaredApproved, exceptions,
      carriedForwardAdditional: declaredApproved.filter(e => !minimumExpressions.includes(e)),
      skipForNewArt: auditedExpressions.filter(e => !expressions.includes(e)),
      missingCompositions: expressions.filter(e => !recorded.has(e)), pendingOwnerApproval: expressions.filter(e => !declaredApproved.includes(e)),
      reusableFaceCandidates: faceMatches.filter(face => face.matches === 1).map(face => face.expression),
      ambiguousFaces: faceMatches.filter(face => face.matches > 1).map(face => face.expression),
      missingSharedFaces: faceMatches.filter(face => face.matches === 0).map(face => face.expression) }
  })
  return { schemaVersion: 1, kind: 'farm-expression-review-plan', approvalGranted: false, pixelVerificationPerformed: false,
    source: 'uma-art-authoring/docs/farm-life-expressions.md#plan-the-reviews',
    ...(audited ? { actor: audited.actor, storyRelease: audited.storyRelease } : {}),
    minimumReviews: rows.reduce((n, row) => n + row.minimumExpressions.length, 0),
    plannedReviews: rows.reduce((n, row) => n + row.expressions.length, 0),
    carriedForwardAdditional: rows.reduce((n, row) => n + row.carriedForwardAdditional.length, 0),
    requiredSharedExpressions: unique(rows.flatMap(row => row.expressions.filter(e => e !== 'neutral'))), rows }
}
