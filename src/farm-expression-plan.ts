import { faceEmoteExpressions } from './spring-emotes.js'

/** Read-only planning. Approval status is taken only from the installed Spring registry. */
export function planFarmExpressions(outfits: readonly string[] = ['spring']) {
  const rows = outfits.includes('spring')
    ? [{ outfit: 'spring', expressions: [...faceEmoteExpressions] }]
    : []
  return {
    schemaVersion: 2,
    kind: 'farm-spring-emotes',
    approvalGranted: false,
    pixelVerificationPerformed: false,
    minimumReviews: rows.length * faceEmoteExpressions.length,
    plannedReviews: rows.length * faceEmoteExpressions.length,
    rows,
  }
}
