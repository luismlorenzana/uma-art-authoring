interface ApprovalRecipe {
  schemaVersion: 1
  reviewed: { directory: string; bundleSha256: string; placementsSha256: string; receipt?: { file: string; sha256: string } }
  album: { directory: string; character: string; version: string }
  owner: { statement: string; date: string; timeZone: string }
  bindings?: Record<string, unknown> & { role?: string; form?: string; equipment?: string }
}
/** Compatibility guard for older local commands. */
export function approveCompleteSpriteAlbum(_recipe: ApprovalRecipe, _directory: string, _options: { dryRun?: boolean } = {}): never {
  throw Error('Existing sprite albums are retired. Registration is closed.')
}
