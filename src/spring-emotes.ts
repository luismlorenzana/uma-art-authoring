/** The complete shared expression set. The standing Spring revision is its only album dependency. */
export const faceEmoteExpressions = ['neutral', 'happy', 'worried', 'pouting', 'tender', 'flustered', 'loving',
  'determined', 'angry', 'relieved', 'thinking'] as const
export function springAddress<T extends {game: import('./art-taxonomy.js').ArtUniverse;subject:string}>({game,subject}:T) {
  return {game,subject,section:'seasonal',slot:'spring',form:'base'} as const
}
