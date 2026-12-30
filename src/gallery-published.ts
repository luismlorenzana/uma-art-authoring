import { join } from 'node:path'
import { galleryDocument } from './gallery-documents.js'
import { universeFolders } from './workspace-layout.mjs'

export interface PublishedBase {
  path: string
  sha256: string
  title: string
  outfit?: string
  number?: number
  source?: string
}

export interface BaseCatalog {
  albums: Record<string, PublishedBase[]>
  retiredDigests?: string[]
}

export function baseCatalog(art: string, slug: keyof typeof universeFolders) {
  const file = join(art, 'base-art', universeFolders[slug] + '.json')
  try {
    const catalog = galleryDocument(file) as BaseCatalog
    if (universeFolders[slug] !== 'uma-farm') return catalog
    const retired = new Set(catalog.retiredDigests)
    for (const looks of Object.values(catalog.albums)) {
      for (const look of looks) if (retiredSelection('uma-farm', look)) retired.add(look.sha256)
    }
    return { ...catalog, retiredDigests: [...retired], albums: Object.fromEntries(Object.entries(catalog.albums).map(([id, looks]) =>
      [id, looks.filter(look => !retiredSelection('uma-farm', look) && !retired.has(look.sha256))])) }
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    return undefined
  }
}

export function retiredSelection(world: string, look: PublishedBase) {
  return world === 'uma-farm' && [look.outfit, look.title].some(value =>
    /^wedding(?:[-_ ](?:night|anniversary|dress|gown|outfit)\b|$)/i.test(value?.trim() ?? ''))
}

export function publishedPath(world: string, actor: string, group: string, sha: string) {
  if (!Object.values(universeFolders).some(value => value === world) || !/^group-[1-5]$/.test(group) ||
      !/^soul-[a-f0-9-]{36}$/.test(actor) || !/^[a-f0-9]{64}$/.test(sha)) throw Error('Invalid Base Art identity')
  return [world, group, actor, 'base-art', sha + '.png'].join('/')
}

export function publishedURL(look: PublishedBase) {
  return '/_gallery/published/' + look.path
}
