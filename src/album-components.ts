import { lstatSync,readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { faceEmoteExpressions } from './spring-emotes.js'
import { artId, artObjectKey, type ArtAddress } from './art-address.js'
import { checksum, localAlbums, type LocalAlbums } from './album-registry.js'
import { ownerPrivatePath } from './owner-private-boundary.mjs'

export const componentFile = 'local-album-components-v3.json'
export type AlbumComponent = Extract<ArtAddress,{ section: 'expression' }> & {
  id:string
  objectKey:string
  file:string
  sha256:string
  bytes:number
  dimensions:[number,number]
  original:string
  role:'shared-emote'
  expression:string
  baseId:string
  baseDigest:string
}

export function componentPath(asset:AlbumComponent) {
  const file = asset.file
  const root = asset.game+'/roster/actors/'+asset.subject+'/'
  if (!file.startsWith(root) || ownerPrivatePath(file) ||
      /private|owner-only|personal-studio|prompt|generation|history|request|edit-note|approval/i.test(file) ||
      file.split('/').some(p=>!/^[a-z0-9][-a-z0-9_.]*$/i.test(p)||p.endsWith('.')) ||
      !file.endsWith('.png')) throw Error('Unsafe component source')
  const tail = file.slice(root.length)
  if (asset.section!=='expression' || asset.form!=='face' || asset.role!=='shared-emote' ||
      asset.slot!==asset.expression || !faceEmoteExpressions.some(m=>m===asset.expression) ||
      asset.dimensions[0]!==asset.dimensions[1] ||
      !/^dialogue-portraits\/emotes\/v\d{3,}\/[a-z-]+\.png$/.test(tail) ||
      !tail.endsWith('/'+asset.expression+'.png')) throw Error('Only the current Spring emotes are active')
  return '/_gallery/media/work/'+file.split('/').map(encodeURIComponent).join('/')
}

export class AlbumComponents {
  readonly keys = new Map<string,AlbumComponent>()
  readonly ids = new Map<string,AlbumComponent>()
  readonly sources = new Map<string,AlbumComponent>()
  readonly members = new Map<string,AlbumComponent[]>()
  constructor(public readonly catalog: LocalAlbums, rows:AlbumComponent[]) {
    for (const row of rows) {
      const actor = row.game+'_'+row.subject
      const source = componentPath(row)
      if (!catalog.actors.has(actor) || row.original!==source || row.id!==artId(row) ||
          row.objectKey!==artObjectKey(row,row.sha256,'png') || this.ids.has(row.id) || this.keys.has(row.objectKey) ||
          this.sources.has(source) || !Number.isSafeInteger(row.bytes) || row.bytes<24 ||
          row.dimensions.length!==2 || !row.dimensions.every(n=>Number.isSafeInteger(n)&&n>0)) throw Error('Invalid component revision')
      const spring = catalog.select({game:row.game,subject:row.subject,section:'seasonal',slot:'spring',form:'base'})
      if (!spring || row.baseId!==spring.id || row.baseDigest!==spring.outputDigest)
        throw Error('Stale Spring expression binding')
      this.ids.set(row.id,row)
      this.keys.set(row.objectKey,row)
      this.sources.set(source,row)
      if (!this.members.has(actor)) this.members.set(actor,[])
      this.members.get(actor)!.push(row)
    }
    for(const [key,actor] of catalog.actors){
      if(!actor.some(x=>x.slot==='spring'&&x.form==='base'))continue
      const selected=this.members.get(key)??[]
      if(selected.length!==faceEmoteExpressions.length||faceEmoteExpressions.some(name=>!selected.some(item=>item.expression===name)))
        throw Error('Every Spring album requires exactly eleven face emotes')
    }
  }
  url(original:string,game:string,subject:string){
    const item=this.sources.get(original)
    if(item?.game!==game||item.subject!==subject)return undefined
    return '/_gallery/album/'+item.objectKey
  }
}

export async function readComponent(root:string,item:AlbumComponent) {
  componentPath(item)
  let file=root
  for (const part of item.file.split('/')) {
    file=join(file,part)
    if(lstatSync(file).isSymbolicLink()) throw Error('Link in component source')
  }
  const data=await readFile(file)
  if(data.length!==item.bytes || checksum(data)!==item.sha256 || data.readUInt32BE(0)!==0x89504e47 ||
      data.readUInt32BE(16)!==item.dimensions[0] || data.readUInt32BE(20)!==item.dimensions[1])throw Error('Component drift')
  return file
}

const cache = new Map<string,{version:string, index:AlbumComponents}>()
export function localComponents(art:string) {
  const file=join(art,componentFile)
  const stat=lstatSync(file,{throwIfNoEntry:false})
  if(!stat){cache.delete(file);return}
  if(!stat.isFile() || stat.isSymbolicLink())throw Error('Unsafe component registry')
  const albums=localAlbums(art)
  if(!albums)return
  const version=[stat.ino,stat.mtimeMs,stat.size,stat.ctimeMs].join(':')
  const hit=cache.get(file)
  if(hit?.version===version && hit.index.catalog===albums)return hit.index
  const input=JSON.parse(readFileSync(file,'utf8'))
  if(input.schemaVersion!==3||!Array.isArray(input.items))throw Error('Invalid component index')
  const index=new AlbumComponents(albums,input.items)
  cache.set(file,{version,index})
  return index
}
