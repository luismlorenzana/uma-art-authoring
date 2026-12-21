import { realpathSync } from 'node:fs'
import { fileFor, workFileURL } from './gallery-lib.js'
import { ownerPrivatePath } from './owner-private-boundary.js'
import { galleryDocument } from './gallery-documents.js'

/** Local review downloads, separate from the playable sprite and its texture URLs. */
export function spriteAlbumFiles(work: string, folder: string) {
  const documents = ['bundle.json', 'asset-placements.json', 'approval.json', 'review-bindings.json', 'provenance.json', 'source-approval.json', 'SHA256.json'].flatMap(name => {
    const file = fileFor(folder, '/' + name)
    const url = file && workFileURL(work, file)
    return url ? [{ label: name, url }] : []
  })
  const provenance = fileFor(folder, '/provenance.json')
  if (provenance) try {
    const source = (galleryDocument(provenance) as { sourceFolder?: unknown }).sourceFolder
    if (typeof source === 'string' && !ownerPrivatePath(source) && workFileURL(work, realpathSync(source))) {
      const review = fileFor(source, '/index.html')
      const url = review && workFileURL(work, review)
      if (url) documents.push({ label: 'Reviewed source package', url })
    }
  } catch { /* Historical sources can live outside the current local mount. */ }
  return documents
}
