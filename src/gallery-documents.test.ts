import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { configureGalleryDocuments, galleryDocument } from './gallery-documents.js'

it('reuses gallery metadata across renderers and refreshes changed or removed source files', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'gallery-documents-')))
  try {
    const file = join(root, 'manifest.json'), cache = join(root, 'cache')
    mkdirSync(cache)
    configureGalleryDocuments(cache)
    writeFileSync(file, '{"assets":["first"]}')
    expect(galleryDocument(file)).toEqual({ assets: ['first'] })
    configureGalleryDocuments(cache)
    expect(galleryDocument(file)).toEqual({ assets: ['first'] })
    writeFileSync(file, '{"assets":["a revised entry"]}')
    expect(galleryDocument(file)).toEqual({ assets: ['a revised entry'] })
    rmSync(file)
    expect(galleryDocument(file)).toBeUndefined()
  } finally {
    configureGalleryDocuments(undefined)
    rmSync(root, { recursive: true, force: true })
  }
})

it('excludes synthetic owner-private documents and links to them before parsing or caching', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'gallery-document-boundary-')))
  try {
    const restricted = join(root, 'owner-private'), file = join(restricted, 'synthetic.json')
    mkdirSync(restricted)
    writeFileSync(file, '{not readable as JSON')
    const alias = join(root, 'linked-album')
    symlinkSync(restricted, alias, process.platform === 'win32' ? 'junction' : 'dir')
    for (const cache of [undefined, join(root, 'cache')]) {
      configureGalleryDocuments(cache)
      expect(galleryDocument(file)).toBeUndefined()
      expect(galleryDocument(join(alias, 'synthetic.json'))).toBeUndefined()
    }
  } finally {
    configureGalleryDocuments(undefined)
    rmSync(root, { recursive: true, force: true })
  }
})
