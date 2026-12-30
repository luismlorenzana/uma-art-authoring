import {join,dirname} from 'node:path'
import {writeFileSync,readFileSync,lstatSync,renameSync} from 'node:fs'
import {authoring} from '../paths.mjs'
import {mirror} from '../src/lib.ts'
import {runDirectory} from './album-run.mjs'
import {localAlbums,checksum,albumIndex} from '../src/album-registry.ts'
import {AlbumComponents,componentFile,readComponent,localComponents} from '../src/album-components.ts'
const folder=runDirectory()

const current=localAlbums(mirror)
const stamp=()=>checksum(readFileSync(join(mirror,albumIndex)))
const guard=stamp()
const input=(root,name)=>{
  const file=join(root,name)
  if(!lstatSync(root).isDirectory()||!lstatSync(file).isFile())throw Error('Invalid input')
  return readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(line=>JSON.parse(line))
}
const records=input(folder,'expressions.jsonl').sort((a,b)=>a.id.localeCompare(b.id,'en'))
const actual=new AlbumComponents(current,records)
const reversed=new AlbumComponents(current,records.toReversed())
for(const r of records){
  if(reversed.keys.get(r.objectKey)!==r||actual.sources.get(r.original)!==r)throw Error('Component order drift')
}
const encoded=Buffer.from(JSON.stringify({schemaVersion:3,items:records}))
const file=join(mirror,componentFile)
const pin=()=>{const stat=lstatSync(file,{throwIfNoEntry:false})
  if(!stat)return
  if(!stat.isFile())throw Error('Invalid registry file')
  return checksum(readFileSync(file))}
const previous=pin()
const hash=checksum(encoded)
if(process.argv.includes('--install')){
  if(hash!==previous){
    if(previous && !process.argv.includes('--from='+previous))throw Error('Use the current registry pin')
    const stage=file+'.'+hash+'.stage'
    writeFileSync(stage,encoded,{flag:'wx',flush:true})
    if(pin()!==previous||stamp()!==guard||checksum(readFileSync(stage))!==hash)throw Error('Selections changed')
    renameSync(stage,file)
  }
  const live=localComponents(mirror)
  if(live.keys.size!==records.length||pin()!==hash)throw Error('Cold read failed')
  console.log({changed:Number(hash!==previous),images:records.length})
} else if(process.argv.includes('--verify')){
  if(pin()!==hash)throw Error('Rebuild the local registry before verifying')
  const live=localComponents(mirror)
  const queue=records.values()
  let checked=0
  async function worker(){
    for(const row of queue){
      const url=live.url(row.original,row.game,row.subject)
      const item=live.keys.get(url.slice('/_gallery/album/'.length))
      if(!item||item.id!==row.id)throw Error('Incorrect component key')
      await readComponent(authoring,item)
      if(++checked%2000===0)console.log({checked})
    }
  }
  await Promise.all(Array.from({length:6},worker))
  if(stamp()!==guard||pin()!==hash||checked!==records.length)throw Error('Changed during verification')
  const receipt={albumDigest:guard,componentDigest:hash,checked,subjects:live.members.size,uniqueKeys:live.keys.size,remoteReads:0}
  writeFileSync(join(folder,'components-verified.json'),JSON.stringify(receipt,null,2),{flag:'wx'})
  console.log({checked,actors:live.members.size})
} else console.log({changed:Number(hash!==previous),images:records.length})
