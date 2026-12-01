import { realpathSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { contained, fileFor } from './gallery-lib.js'
import { galleryDocument } from './gallery-documents.js'

/** Local review downloads, separate from the playable sprite and its texture URLs. */
export function spriteAlbumFiles(work: string, folder: string) {
  const root = realpathSync(work)
  const documents = ['bundle.json', 'asset-placements.json', 'approval.json', 'review-bindings.json', 'provenance.json', 'source-approval.json', 'SHA256.json'].flatMap(name => {
    const file = fileFor(folder, '/' + name)
    return file && contained(root, file) ? [{ label: name, url: '/' + relative(root, file).split(sep).map(encodeURIComponent).join('/') }] : []
  })
  const provenance = fileFor(folder, '/provenance.json')
  if (provenance) try {
    const source = (galleryDocument(provenance) as { sourceFolder?: unknown }).sourceFolder
    if (typeof source === 'string' && contained(root, realpathSync(source))) {
      const review = fileFor(source, '/index.html')
      if (review && contained(root, review)) documents.push({ label: 'Reviewed source package', url: '/' + relative(root, review).split(sep).map(encodeURIComponent).join('/') })
    }
  } catch { /* Historical sources can live outside the current local mount. */ }
  return documents
}
