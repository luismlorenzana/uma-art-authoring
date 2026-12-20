import { renderGalleryPage } from './gallery-pages.js'
import { configureGalleryDocuments } from './gallery-documents.js'
import { fileURLToPath } from 'node:url'

configureGalleryDocuments(fileURLToPath(new URL('../.cache/gallery-documents/', import.meta.url)))

process.once('message', async ({ mounts, pathname, query }) => {
  try {
    const page = await renderGalleryPage(mounts, pathname, new URLSearchParams(query))
    process.send({ page })
  } catch (error) {
    console.error('Could not render a gallery page.', error)
    process.send({})
  }
})
process.once('disconnect', () => process.exit())
