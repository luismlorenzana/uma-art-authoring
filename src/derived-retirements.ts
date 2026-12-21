export interface DerivedRetirements {
  expressions: ReadonlySet<string>
  sprites: ReadonlySet<string>
  splashes: ReadonlySet<string>
  baseArt: ReadonlySet<string>
  officialRosterOnly: boolean
  enemyGalleryPaused: boolean
}

const sha256 = /^[a-f0-9]{64}$/
export const emptyDerivedRetirements: DerivedRetirements = {
  expressions: new Set(), sprites: new Set(), splashes: new Set(), baseArt: new Set(),
  officialRosterOnly: false, enemyGalleryPaused: false,
}
export const derivedRetirementIndex = 'derived-retirement.json'

/** Only this world's exact, published derivative digests are withdrawn. */
export function parseDerivedRetirements(source: string | null, universe: string): DerivedRetirements {
  if (source === null) return emptyDerivedRetirements
  const data = JSON.parse(source) as {
    schemaVersion?: unknown; kind?: unknown; universe?: unknown; expressions?: unknown; sprites?: unknown; splashes?: unknown
    baseArt?: unknown; officialRosterOnly?: unknown; enemyGalleryPaused?: unknown
  } | null
  if (data?.schemaVersion !== 1 || data.kind !== 'derived-art-retirement' || data.universe !== universe) {
    throw new Error('Invalid derived art retirement index for ' + universe)
  }
  const digests = (value: unknown): ReadonlySet<string> => {
    if (!Array.isArray(value) || value.some((digest) => typeof digest !== 'string' || !sha256.test(digest))) {
      throw new Error('A derived art retirement entry needs a SHA-256 digest')
    }
    return new Set(value)
  }
  if ([data.officialRosterOnly, data.enemyGalleryPaused].some(value => value !== undefined && typeof value !== 'boolean')) {
    throw new Error('Invalid art publication scope for ' + universe)
  }
  return {
    expressions: digests(data.expressions), sprites: digests(data.sprites),
    splashes: data.splashes === undefined ? new Set() : digests(data.splashes),
    baseArt: data.baseArt === undefined ? new Set() : digests(data.baseArt),
    officialRosterOnly: data.officialRosterOnly === true, enemyGalleryPaused: data.enemyGalleryPaused === true,
  }
}

interface PortraitPieces {
  bases: { id: string; sha256: string }[]
  faces: { id: string; sha256: string }[]
  portraits?: { id: string; sha256: string }[]
  states: { base: string; face: string | null; portrait?: string | null }[]
}

/** Keep the newer pieces. An approved state can publish when both exact parts are available. */
export function retirePortraitPieces<T extends PortraitPieces>(set: T, retired: ReadonlySet<string>): T {
  if (retired.size === 0) return set
  const bases = set.bases.filter((piece) => !retired.has(piece.sha256))
  const faces = set.faces.filter((piece) => !retired.has(piece.sha256))
  const baseIds = new Set(bases.map((piece) => piece.id))
  const faceIds = new Set(faces.map((piece) => piece.id))
  const portraits = set.portraits?.filter((piece) => !retired.has(piece.sha256))
  const portraitIds = new Set(portraits?.map((piece) => piece.id))
  const states = set.states.filter((state) => baseIds.has(state.base) &&
    (state.face === null || faceIds.has(state.face)) && (!state.portrait || portraitIds.has(state.portrait)))
  return { ...set, bases, faces, ...(portraits ? { portraits } : {}), states }
}
