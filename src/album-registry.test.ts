import { expect, test } from 'vitest'
import { artId, artObjectKey, type ArtAddress } from './art-address.js'
import { LocalAlbums, type Selection, parseSelections } from './album-registry.js'

function sample(form:'base'|'splash', revision:string):Selection{
  const address:ArtAddress={game:'uma-farm',section:'date',slot:'work',subject:'demo-1',form}
  const hash=revision.repeat(64)
  const base=artId({...address,form:'base'})
  return {...address,id:artId(address),objectKey:artObjectKey(address,hash,'png'),bytes:104,dimensions:[12,14],
    sourceDigest:hash,outputDigest:hash,approvedRelativePath:'demo/a.png',approvalReference:'manifest.json',legacyOutfit:'farm-work',
    dependencyIds:form==='base'?[]:[base],baseId:form==='base'?null:base,baseDigest:form==='base'?null:'a'.repeat(64)}
}
test('cold read, canonical lookup and dependency closure survive ordering changes',()=>{
  const base=sample('base','a')
  const scene=sample('splash','b')
  const album=parseSelections(Buffer.from([scene,base].map(row=>JSON.stringify(row)).join('\n')))
  expect(album.select(base)).toEqual(base)
  expect(album.keys.get(scene.objectKey)?.baseDigest).toBe(base.outputDigest)
  expect(album.looks(base.game,base.subject,'splash')?.[0]?.url).toContain(scene.objectKey)
  expect(album.looks(base.game,'absent','base')).toBeUndefined()
})
test('a saved derivative cannot revive a previous or missing base',()=>{
  const base=sample('base','a')
  const splash=sample('splash','b')
  expect(()=>new LocalAlbums([sample('base','c'),splash])).toThrow()
  expect(()=>new LocalAlbums([splash])).toThrow()
  expect(()=>new LocalAlbums([base,{...splash,baseId:base.id,dependencyIds:[]}])).toThrow()
  expect(()=>new LocalAlbums([base,{...base}])).toThrow()
  expect(()=>new LocalAlbums([{...base,legacyOutfit:'wedding'}])).toThrow()
  expect(()=>new LocalAlbums([{...base,outputDigest:'d'.repeat(64)}])).toThrow()
  expect(()=>new LocalAlbums([{...base,subject:'demo-2'}])).toThrow()
})


test('preview rejects alias drift, duplicate source links and dependencies from other games', () => {
  const base=sample('base','a')
  const scene=sample('splash','b')
  expect(()=>new LocalAlbums([{...base,legacyOutfit:'swimsuit'}])).toThrow()
  expect(()=>new LocalAlbums([base,{...scene,dependencyIds:[base.id,base.id]}])).toThrow()
  expect(()=>new LocalAlbums([{...base,dependencyIds:[base.id]}])).toThrow()
  const address={...base,game:'uma-quest' as const,subject:'demo-2'}
  const foreign={...address,id:artId(address),objectKey:artObjectKey(address,base.outputDigest,'png'),legacyOutfit:'work-outfit'}
  expect(()=>new LocalAlbums([base,foreign,{...scene,dependencyIds:[base.id,foreign.id]}])).toThrow()
})

test('Farm Work keeps temporary fitting images out of album roles and scene dependencies', () => {
  const base = sample('base','a')
  const scene = sample('splash','b')
  const plate = 'uma-farm/roster/actors/demo-1/splash-art/example/working-base/v001/candidate/farm-work.png'
  expect(() => new LocalAlbums([{...base,approvedRelativePath:plate},scene])).toThrow(/working plates/)
  expect(() => new LocalAlbums([base,{...scene,approvedRelativePath:plate}])).toThrow(/working plates/)
  const other = {...base,subject:'demo-2'}
  const donor = {...other,id:artId(other),objectKey:artObjectKey(other,base.outputDigest,'png')}
  expect(() => new LocalAlbums([base,donor,{...scene,dependencyIds:[base.id,donor.id]}])).toThrow(/selected album base/)
})
