import { createHash } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ART_LABELS, artId, parseArtObjectKey, verifyArtPair, type ArtAddress } from './art-address.js'
import { ownerPrivatePath } from './owner-private-boundary.mjs'
import { albumLabel, legacyAddress } from './album-selection.js'

export type Selection = ArtAddress & {
  id: string
  objectKey: string
  sourceDigest: string
  outputDigest: string
  approvedRelativePath: string
  approvalReference: string
  legacyOutfit: string
  bytes: number
  dimensions: [number, number]
  baseId?: string | null
  baseDigest?: string | null
  dependencyIds: string[]
}

export const albumIndex = 'local-albums-v2.jsonl'
export const checksum = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')

function checkPlate(item: Selection) {
  const file = item.approvedRelativePath
  if (item.game === 'uma-farm' && /(?:^|\/)(?:working-base|temporary-base)(?:\/|$)/i.test(file)) {
    throw Error('Temporary Farm working plates cannot be album selections')
  }
}

export function revisionFile(work:string, item:Selection) {
  checkPlate(item)
  const file=item.approvedRelativePath
  if (ownerPrivatePath(file) || /private|owner-only|personal-studio|prompt|generation|history|request|edit-note|approval/i.test(file) ||
      !file.endsWith('.png') || file.split('/').some(p=>!/^[a-z0-9][a-z0-9_.-]*$/i.test(p)||p.endsWith('.'))) throw Error('Invalid album media')
  const mirror = 'published/art/base-art/images/'+item.outputDigest+'.png'
  if (!file.startsWith(item.game+'/roster/actors/'+item.subject+'/') &&
      !file.startsWith(item.game+'/roster/approved/'+item.subject+'/') &&
      !file.startsWith(item.game+'/roster/splash-art/images/') &&
      file!=='published/art/'+item.objectKey && file!==mirror) throw Error('Unknown approved location')
  let current=work
  for(const segment of file.split('/')){
    current=join(current,segment)
    if(lstatSync(current).isSymbolicLink())throw Error('Link in approved source')
  }
  return current
}

export async function readRevision(work:string,item:Selection) {
  const file=revisionFile(work,item)
  const bytes=await readFile(file)
  if(bytes.length!==item.bytes||checksum(bytes)!==item.outputDigest ||
     bytes.readUInt32BE(0)!==0x89504e47 || bytes.readUInt32BE(16)!==item.dimensions[0]||
     bytes.readUInt32BE(20)!==item.dimensions[1]) throw Error('Selected PNG revision changed')
  return file
}

const displayOrder = Object.values(ART_LABELS).flatMap(group => Object.keys(group))
function selectionOrder(item: Selection) {
  const index = displayOrder.indexOf(item.slot)
  return index < 0 ? displayOrder.length : index
}

/** One selected revision per canonical ID. Base changes invalidate dependent scenes. */
export class LocalAlbums {
  readonly ids = new Map<string, Selection>()
  readonly keys = new Map<string, Selection>()
  readonly origins = new Map<string,Selection[]>()
  readonly actors = new Map<string,Selection[]>()
  constructor(records:Selection[]) {
    for (const x of records) {
      const {address,sha256,format}=parseArtObjectKey(x.objectKey)
      if(artId(address)!==x.id || artId(x)!==x.id || this.ids.has(x.id)||this.keys.has(x.objectKey.toLowerCase())||
        x.outputDigest!==sha256||x.sourceDigest!==sha256||format!=='png'||!x.approvalReference||
        !Number.isSafeInteger(x.bytes)||x.bytes<24||!Array.isArray(x.dimensions)||x.dimensions.length!==2||
        !x.dimensions.every(n=>Number.isSafeInteger(n)&&n>0)||!Array.isArray(x.dependencyIds)) throw Error('Invalid selection')
      if (x.form!=='base'&&x.form!=='splash'||/(^|[-_])(duos?|sprites?)([-_]|$)/i.test(x.slot)||/(^|[-_])(duos?|sprites?)([-_]|$)/i.test(x.legacyOutfit))throw Error('Retired role')
      if (x.game==='uma-farm' && /^wedding(?:-|$)/i.test(x.legacyOutfit)) throw Error('Retired selection')
      if (x.game === 'uma-farm' && x.slot === 'work' && x.form === 'splash' &&
          (x.dependencyIds.length !== 1 || x.dependencyIds[0] !== x.baseId)) {
        throw Error('Farm Work scenes depend only on the selected album base')
      }
      checkPlate(x)
      const registered = legacyAddress(x.game, x.subject, x.legacyOutfit, x.form === 'splash' ? 'splash' : 'base')
      if (registered && artId(registered) !== x.id) throw Error('Outfit disagrees with the canonical selection')
      this.ids.set(x.id,x)
      this.keys.set(x.objectKey,x)
      const source=x.approvedRelativePath.toLowerCase()
      if(!this.origins.has(source))this.origins.set(source,[])
      this.origins.get(source)!.push(x)
      const key=x.game+'_'+x.subject
      if(!this.actors.has(key))this.actors.set(key,[])
      this.actors.get(key)!.push(x)
    }
    for (const x of records) {
      for (const id of x.dependencyIds) {
        const dep = this.ids.get(id)
        if (!dep || dep.game !== x.game || dep.form !== 'base' || x.form !== 'splash') throw Error('Invalid source dependency')
      }
      if (new Set(x.dependencyIds).size !== x.dependencyIds.length) throw Error('Duplicate dependency')
      if(x.form!=='splash')continue
      const base=x.baseId && this.ids.get(x.baseId)
      if(!base||base.outputDigest!==x.baseDigest||!x.dependencyIds.includes(base.id))throw Error('Unverified splash base')
      verifyArtPair(base,x)
    }
  }

  select(address:ArtAddress) {return this.ids.get(artId(address))}

  reference(url:string,game:string,subject:string){
    const prefix='/_gallery/media/work/'
    if(!url.startsWith(prefix))return url
    let file:string
    try{file=url.slice(prefix.length).split('/').map(decodeURIComponent).join('/')}catch{return url}
    // Only remap exact manifest-owned paths. References to previous inputs retain their own bytes.
    const matches=this.origins.get(file.toLowerCase())?.filter(r=>r.game===game && r.subject===subject && r.form==='base')
    return matches?.length===1?'/_gallery/album/'+matches[0]!.objectKey:url
  }

  looks(game:string,subject:string,form:'base'|'splash') {
    return this.actors.get(game+'_'+subject)?.filter(x=>x.form===form)
      .sort((a,b) => selectionOrder(a) - selectionOrder(b) || a.id.localeCompare(b.id,'en'))
      .map(x=>({
      albumSection:x.section, albumSlot:x.slot, albumId:x.id,
      url:'/_gallery/album/'+x.objectKey, label:albumLabel(x), outfit:x.legacyOutfit,
      status:'Approved' as const, ...(x.section==='date'?{baseArtGroup:'date' as const}:{})
    }))
  }
}

export function parseSelections(bytes:Buffer) {
  return new LocalAlbums(bytes.toString('utf8').trim().split('\n').filter(Boolean).map(line=>JSON.parse(line)))
}
const loaded=new Map<string,{signature:string,catalog:LocalAlbums}>()
export function localAlbums(art:string) {
  const path=join(art,albumIndex)
  const stat=lstatSync(path,{throwIfNoEntry:false})
  if(!stat){loaded.delete(path);return}
  if(!stat.isFile()||stat.isSymbolicLink())throw Error('Unsafe selection')
  const signature=[stat.ino,stat.mtimeMs,stat.size,stat.ctimeMs].join(':')
  if(loaded.get(path)?.signature!==signature)loaded.set(path,{signature,catalog:parseSelections(readFileSync(path))})
  return loaded.get(path)!.catalog
}
