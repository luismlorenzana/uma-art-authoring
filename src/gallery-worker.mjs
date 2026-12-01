import { galleryPage } from './gallery-pages.js'
import { configureGalleryDocuments } from './gallery-documents.js'
import { fileURLToPath } from 'node:url'

configureGalleryDocuments(fileURLToPath(new URL('../.cache/gallery-documents/', import.meta.url)))

process.once('message', ({ mounts, pathname, query }) => {
  try {
    const page = galleryPage(mounts, pathname, new URLSearchParams(query))
    process.send({ page })
  } catch (error) {
    console.error('Could not render a gallery page.', error)
    process.send({})
  }
})
process.once('disconnect', () => process.exit())
