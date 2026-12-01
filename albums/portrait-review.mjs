/** Recorded reviews for this base, in collection order. Never invent a Cartesian product. */
export function recordedExpressions(asset, order) {
  const recorded = new Set(['neutral', ...(asset.outputs ?? []).map(o => o.expression)])
  return order.filter(expression => recorded.has(expression))
}

/** An absent expression is a labelled neutral fallback, without approval of the requested state. */
export function portraitReview(asset, requested) {
  const state = requested === 'neutral' ? null : (asset.outputs ?? []).find(o => o.expression === requested) ?? null
  const missing = requested !== 'neutral' && state === null
  return { requested, expression: missing ? 'neutral' : requested, state, missing,
    ownerApproved: !missing && (state ? state.ownerApproved === true : asset.neutralOwnerApproved === true) }
}

/** Use the recorded face when present, with an outfit-aware lookup for earlier recipes. */
export function portraitFace(asset, state, faces) {
  if (!state) return null
  if (state.face) return faces.find(face => face.file === state.face) ?? null
  const candidates = faces.filter(face => face.expression === state.expression && (!face.character || face.character === asset.character))
  return candidates.find(face => face.outfitScope?.includes(asset.outfit))
    ?? candidates.find(face => !face.outfitScope)
    ?? null
}
