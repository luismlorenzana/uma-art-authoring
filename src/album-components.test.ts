import {faceEmoteExpressions} from './spring-emotes.js'
import {expect,test} from 'vitest'
import {AlbumComponents,componentPath,type AlbumComponent} from './album-components.js'
import {albumChecklist} from './album-checklist.js'
import {LocalAlbums,type Selection} from './album-registry.js'
import {artId,artObjectKey,type ArtAddress} from './art-address.js'

const base={game:'uma-farm',subject:'sample-1',section:'date',slot:'work',form:'base'} as const
const hash='3'.repeat(64)
function look(address:ArtAddress,digest:string,role:string):Selection{
  const dependencyIds=address.form==='splash'?[artId(base)]:[]
  return {...address,id:artId(address),objectKey:artObjectKey(address,digest,'png'),legacyOutfit:role,
    sourceDigest:digest,outputDigest:digest,bytes:41,dimensions:[2,4],approvedRelativePath:'sample.png',
    approvalReference:'manifest.json',dependencyIds,...(dependencyIds.length?{baseId:artId(base),baseDigest:hash}:{})}
}
const work=look(base,hash,'farm-work')
const plate=look({...base,form:'splash'},'2'.repeat(64),'farm-work')
const spring=look({...base,section:'seasonal',slot:'spring'},'4'.repeat(64),'spring')
const db=new LocalAlbums([plate,work,spring])
const actor=base.game+'/roster/actors/'+base.subject+'/'
const emote={game:base.game,subject:base.subject,section:'expression',slot:'happy',form:'face'} as const
function face():AlbumComponent{
  const file=actor+'dialogue-portraits/emotes/v001/happy.png'
  return {...emote,id:artId(emote),objectKey:artObjectKey(emote,hash,'png'),file,expression:'happy',role:'shared-emote',baseId:spring.id,baseDigest:spring.outputDigest,
    original:'/_gallery/media/work/'+file,bytes:38,dimensions:[2,2],sha256:hash}
}
function allFaces(){return faceEmoteExpressions.map(expression=>{
  const row=face(),address={...emote,slot:expression}
  return {...row,slot:expression,expression,id:artId(address),objectKey:artObjectKey(address,hash,'png'),
    file:row.file.replace('happy.png',expression+'.png'),original:row.original.replace('happy.png',expression+'.png')}
})}
test('one actor-level mood maps to one canonical key and cannot cross a roster',()=>{
  const f=face(),media=new AlbumComponents(db,allFaces())
  expect(media.url(f.original,f.game,f.subject)).toBe('/_gallery/album/'+f.objectKey)
  expect(media.url(f.original,'uma-quest',f.subject)).toBeUndefined()
  expect(()=>new AlbumComponents(db,[...allFaces(),f])).toThrow()
  expect(()=>new AlbumComponents(db,[{...f,sha256:'0'.repeat(64)}])).toThrow()
  expect(()=>componentPath({...f,expression:'neutral'})).toThrow()
  expect(()=>componentPath({...f,file:actor+'dialogue-portraits/emotes/../happy.png'})).toThrow()
  expect(()=>componentPath({...f,file:actor+'dialogue-portraits/profile-crops/wedding/v001/happy.png',role:'outfit-crop'} as unknown as AlbumComponent)).toThrow()
})
test('sprite sources and wardrobe-specific crops cannot enter selection',()=>{
  const asset=face()
  expect(()=>componentPath({...asset,section:'sprite',form:'sheet'} as unknown as AlbumComponent)).toThrow()
  expect(()=>componentPath({...asset,role:'outfit-crop'} as unknown as AlbumComponent)).toThrow()
  expect(()=>new AlbumComponents(db,[asset])).toThrow()
  expect(()=>new AlbumComponents(db,allFaces().map(x=>({...x,baseDigest:hash})))).toThrow()
  const idx=new AlbumComponents(db,allFaces())
  const row=albumChecklist(db,idx,base.game,base.subject)!
  expect(row.faces).toBe(11)
  expect(row.search).not.toMatch(/sprite|duo-splash/)
  expect(row.dates.filter(d=>d.paired)).toHaveLength(1)
})
test('neither archived crop paths nor alternate actors can replace a shared face',()=>{
  const current=face()
  for(const file of [
    current.file.replace('/emotes/', '/emotes/owner-only/'),
    current.file.replace('/emotes/', '/emotes/../../'),
    current.file.replace('/emotes/', '/emotes//'),
    current.file.replace('sample-1','sample-2'),
    current.file.replace('happy.png','happy.private.png'),
    current.file.replace('happy.png','happy.png.'),
  ])expect(()=>componentPath({...current,file})).toThrow()
  expect(()=>new AlbumComponents(db,[{...current,dimensions:[2,9]}])).toThrow()
  expect(()=>new AlbumComponents(db,[{...current,original:current.original+'?key=2'}])).toThrow()
})
test('a stale splash digest is rejected even if the date addresses match',()=>{
  const next=look(base,'f'.repeat(64),'farm-work')
  expect(()=>new LocalAlbums([next,plate])).toThrow()
  const partial=albumChecklist(new LocalAlbums([next]),undefined,base.game,base.subject)!
  expect(partial.dates.some(x=>x.paired)).toBe(false)
  expect(partial.bases).toBe(1)
  expect(partial.splashes).toBe(0)
})

test('a pinned input link changes only for its exact subject, world and standing source',()=>{
  const file='uma-farm/roster/actors/sample-1/v001/base.png'
  const url='/_gallery/media/work/'+file
  const index=new LocalAlbums([{...work,approvedRelativePath:file},plate])
  expect(index.reference(url,base.game,base.subject)).toEqual('/_gallery/album/'+work.objectKey)
  expect(index.reference(url,base.game,'sample-2')).toBe(url)
  expect(index.reference(url,'uma-quest',base.subject)).toBe(url)
  const historical=url.replace('/v001/','/v002/')
  expect(index.reference(historical,base.game,base.subject)).toBe(historical)
  expect(index.reference(url+'?alternate=1',base.game,base.subject)).toBe(url+'?alternate=1')
})
