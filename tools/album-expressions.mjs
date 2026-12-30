import {authoring,content} from '../paths.mjs'
import {mirror} from '../src/lib.ts'
import {join,relative,sep} from 'node:path'
import {readFileSync,writeFileSync,lstatSync} from 'node:fs'
import {localAlbums,checksum,albumIndex} from '../src/album-registry.ts'
import {approvedFaceEmotes,faceEmoteExpressions} from '../src/profile-crops.ts'
import {artId,artObjectKey} from '../src/art-address.ts'
import {runDirectory} from './album-run.mjs'
import {ownerPrivatePath} from '../src/owner-private-boundary.mjs'
const dir=runDirectory()
const registry=localAlbums(mirror)
const records=[]
const coverage=[]
const digest=checksum(readFileSync(join(mirror,albumIndex)))
const counts={}
let checked=0
for(const looks of registry.actors.values()){
  const {game,subject}=looks[0]
  if(!/^soul-[a-f0-9-]{36}$/.test(subject))throw Error('Unexpected subject')
  const folder=join(authoring,game,'roster','actors',subject)
  const entry={folder,identity:subject,id:subject}
  const spring=registry.select({game,subject,section:'seasonal',slot:'spring',form:'base'})
  if(!spring)throw Error('Select the Spring base before importing expressions')
  const moods=approvedFaceEmotes(authoring,entry)
  const add=crop=>{
    const {expression,url,width,height}=crop
    const slot=expression
    const address={game,subject,section:'expression',slot,form:'face'}
    const prefix='/_gallery/media/work/'
    if(!url.startsWith(prefix)||ownerPrivatePath(url))throw Error('Unsupported portrait route')
    const file=url.slice(prefix.length).split('/').map(decodeURIComponent).join('/')
    if(!file.startsWith(game+'/roster/actors/'+subject+'/dialogue-portraits/')||
      /private|personal-studio|generation|request|approval|prompt|history|edit-note/i.test(file)||
      !file.endsWith('/'+expression+'.png')||file.split('/').some(v=>!/^[a-z0-9][-a-z0-9_.]*$/i.test(v)))throw Error('Wrong expression location')
    const bytes=readFileSync(join(authoring,file))
    const hash=checksum(bytes)
    records.push({...address,id:artId(address),objectKey:artObjectKey(address,hash,'png'),file,sha256:hash,bytes:bytes.length,
      dimensions:[width,height],expression,role:'shared-emote',baseId:spring.id,baseDigest:spring.outputDigest,original:url})
  }
  for(const crop of moods)add(crop)
  coverage.push({game,subject,expected:faceEmoteExpressions.length,verified:moods.length,missing:faceEmoteExpressions.filter(key=>!moods.some(x=>x.expression===key))})
  counts[game]=(counts[game]??0)+moods.length
  if(++checked%100===0)console.log({checked,images:records.length})
}
if(checksum(readFileSync(join(mirror,albumIndex)))!==digest||new Set(records.map(x=>x.id)).size!==records.length)throw Error('Gallery changed')
const save=(file,data)=>writeFileSync(join(dir,file),data.map(q=>JSON.stringify(q)+'\n').join(''),{flag:'wx'})
save('expressions.jsonl',records)
save('expressions-coverage.jsonl',coverage)
console.log({counts,actors:checked})
