import {localComponents,readComponent} from '../src/album-components.ts'
// Local only. One selector and one dependency graph from intake through offline export.
import { readFileSync,realpathSync,writeFileSync,existsSync,renameSync,lstatSync } from 'node:fs'
import { join } from 'node:path'
import { runDirectory } from './album-run.mjs'
import { parseSelections,albumIndex,checksum,localAlbums,readRevision } from '../src/album-registry.ts'
import { parseArtId, artId, artObjectKey, parseArtObjectKey } from '../src/art-address.ts'

const dir=runDirectory()
const root=realpathSync('content')
const mirror=join(root,'published/art')
const components=localComponents(mirror)
const operation=process.argv[3]
const input=process.argv[4]
const selectionFile=join(dir,'approved.jsonl')
const data=readFileSync(selectionFile)
const sha=checksum(data)
const catalog=parseSelections(data)
const receipt=()=>JSON.parse(readFileSync(join(dir,'preview.json')))
const offline=()=> {
  const pin=receipt()
  const report=JSON.parse(readFileSync(join(dir,'verification.json')))
  if(pin.verifiedAt!==report.verifiedAt || report.selectedInventoryDigest!==sha || pin.plan!==checksum(readFileSync(join(dir,'dry-run.jsonl'))) ||
    pin.digest!==sha || pin.selected!==catalog.ids.size || pin.remoteWrites!==0 || pin.staleLegacyMirrors!==0)
    throw Error('Selection has changed. Run verification again.')
}
const find=(key)=>{
  const requested=key.includes('/') ? parseArtObjectKey(key).address : parseArtId(key)
  const item=catalog.select(requested)
  if (!item || (key.includes('/')&&item.objectKey!==key)) throw Error('Revision outside active album')
  return item
}

switch(operation) {
  case 'create': {
    const address=parseArtId(input)
    const key=artObjectKey(address,process.argv[5],'png')
    if(address.section==='sprite'||address.form==='sheet'||/(^|-)(duos?|sprites?|wedding)(-|$)/.test(address.slot))throw Error('Retired role')
    if(address.section==='expression'){
      const selected = components?.ids.get(input)
      if(!selected)throw Error('Supply a current Spring expression binding before creating its next revision')
      await readRevision(root,find(selected.baseId))
      console.log({id:artId(address),objectKey:key,status:'proposed',expression:selected.expression,
        actorScoped:true,needsNewEvidence:true})
      break
    }
    if(address.section==='other'||(address.form!=='base'&&address.form!=='splash'))throw Error('Register the approved variant or binding first')
    if (address.form==='splash'&&!catalog.select({...address,form:'base'}))throw Error('Missing base')
    console.log({id:artId(address),objectKey:key,status:'proposed'})
    break
  }
  case 'review':
  case 'verify':
  case 'approve': {
    const dependent=components?.ids.get(input)??components?.keys.get(input)
    if(dependent){
      if(operation==='approve')throw Error('A technical mapping cannot grant a new approval. Import a pinned approved selection.')
      await readComponent(root,dependent)
      await readRevision(root,find(dependent.baseId))
      console.log({action:operation,verified:true,section:dependent.section,springPinned:true})
      break
    }
    const entry=find(input)
    if(operation==='approve' && (process.argv[5]!==entry.sourceDigest || !entry.approvalReference))
      throw Error('Approval import requires an existing exact revision')
    await readRevision(root,entry)
    const dependencies=entry.dependencyIds.map(id=>find(id))
    for (const other of dependencies)await readRevision(root,other)
    console.log({action:operation,verified:true,dependencies:dependencies.length,existingSelection:true})
    break
  }
  case 'pair': {
    const base=find(input)
    if(base.section!=='date'||base.form!=='base')throw Error('Choose the selected date base ID')
    const scene=catalog.select({...base,form:'splash'})
    if(!scene || scene.baseDigest!==base.outputDigest||scene.baseId!==base.id)throw Error('Unresolved scene')
    await Promise.all([readRevision(root,scene),readRevision(root,base)])
    console.log({verified:true,subjectMatch:true,selectedBase:true,dependencies:scene.dependencyIds.length})
    break
  }
  case 'publisher-preview': {
    // Preview only keys in the byte-verified local selection.
    offline()
    const hashes=new Set()
    for (const row of catalog.ids.values()) {
      if(hashes.has(row.objectKey)||catalog.keys.get(row.objectKey)!==row)throw Error('Publisher key drift')
      hashes.add(row.objectKey)
    }
    if(components){
      for(const item of components.ids.values()){
        if(hashes.has(item.objectKey)||components.keys.get(item.objectKey)!==item)throw Error('Duplicate component key')
        if(catalog.ids.get(item.baseId)?.outputDigest!==item.baseDigest)throw Error('Changed Spring base')
        hashes.add(item.objectKey)
      }
    }
    console.log({objects:catalog.ids.size,componentKeys:components?.ids.size??0,keys:hashes.size,remoteWrites:0})
    break
  }
  case 'refresh': {
    offline()
    for (const face of components?.ids.values()??[]) {
      if (catalog.ids.get(face.baseId)?.outputDigest!==face.baseDigest) throw Error('Reverify the Spring emote set before changing its base')
    }
    const destination=join(mirror,albumIndex)
    const current=localAlbums(mirror)
    if(existsSync(destination) && checksum(readFileSync(destination))===sha){
      console.log({changes:0,entries:current.ids.size})
      break
    }
    if(current && process.argv[4]!==checksum(readFileSync(destination)))throw Error('Refresh needs the current index digest')
    if(process.argv.at(-1)!=='--apply'){
      console.log({changes:1,entries:catalog.ids.size})
      break
    }
    if (['published','published/art'].some(f=>lstatSync(join(root,f)).isSymbolicLink())) throw Error('Redirected local mirror')
    const stage=join(mirror,albumIndex+'.'+sha+'.pending')
    writeFileSync(stage,data,{flag:'wx',flush:true})
    if(checksum(readFileSync(stage))!==sha)throw Error('Index write failed')
    if(existsSync(destination)&&checksum(readFileSync(destination))!==input)throw Error('Concurrent selection change')
    renameSync(stage,destination)
    const fresh=localAlbums(mirror)
    if(fresh.ids.size!==catalog.ids.size||checksum(readFileSync(destination))!==sha)throw Error('Offline reopening failed')
    console.log({changes:1,entries:fresh.ids.size})
    break
  }
  default:throw Error('Choose create, review, approve, verify, pair, refresh or publisher-preview')
}
