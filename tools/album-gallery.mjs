import {albumRoster,memberPath,tierRoot,groupKeys,tierKeys,groupTitle,tierTitle} from '../src/album-navigation.ts'
import {authoring,content,platformContent} from '../paths.mjs'
import {mirror,enemyMirror} from '../src/lib.ts'
import {join} from 'node:path'
import {readFileSync,writeFileSync,lstatSync,renameSync,mkdirSync} from 'node:fs'
import {galleryPage} from '../src/gallery-pages.ts'
import {canonAlbumBoards} from '../src/canon-albums.ts'
import {universes} from '../src/gallery-data.ts'
import {worldSlug} from '../src/art-layout.ts'
import {localAlbums,albumIndex,checksum} from '../src/album-registry.ts'
import {localComponents,componentFile} from '../src/album-components.ts'
import {albumChecklist} from '../src/album-checklist.ts'
const mounts={work:authoring,art:mirror,enemy:enemyMirror,canonRoster:join(platformContent,'authoring/neutral-roster/editions-v2.json'),farmSpring:join(content,'reference-cache','farm-spring')}
const registry=localAlbums(mirror)
const extras=localComponents(mirror)
if(!registry||!extras)throw Error('Install the validated album and component selections first')
const pin=()=>[albumIndex,componentFile].map(file=>checksum(readFileSync(join(mirror,file)))).join(':')
const initial=pin()
const audit=process.argv.includes('--routes')
const write=process.argv.includes('--generate')
const check=process.argv.includes('--check')
const migration=join(content,'album-migration')
const outputName=process.env.UMA_ALBUM_CHECKLIST ?? 'local-albums'
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(outputName) || /private|owner-only|studio/i.test(outputName)) throw Error('Invalid checklist folder')
const root=join(migration,outputName)
if (write || check) {
  for (const dir of [migration,root]) {
    const stat = lstatSync(dir,{throwIfNoEntry:false})
    if (stat && (!stat.isDirectory() || stat.isSymbolicLink())) throw Error('Invalid checklist folder')
    if (!stat && write) mkdirSync(dir)
  }
}
const games=process.argv.slice(2).filter(arg=>!arg.startsWith('-'))
const page=route=>{
  const html=galleryPage(mounts,route,new URLSearchParams())
  if(!html||!html.startsWith('<!doctype html>'))throw Error('Broken gallery page')
  return html
}
let links=0,generated=0,frames=0
const seen=new Set()
const html=[]
const roster=[]
for (const universe of ['farm-life','cyberpunk','high-fantasy'].map(slug=>universes.find(u=>u.slug===slug))) {
  const game=worldSlug(universe)
  if(games.length&&!games.includes(universe.slug)&&!games.includes(game))continue
  const home='/character-art/'+game
  const checklist=page(home+'/checklist')
  const boards=canonAlbumBoards(mounts,universe)
  const members=albumRoster(boards).map(({board,entry})=>[entry,memberPath(universe,board,entry)])
  const tierMenu=page(home)
  for (const group of groupKeys) {
    const saved=page(home+'/'+group)
    if (!tierKeys.every(key=>saved.includes('href="'+tierRoot(universe,key)+'/'+group+'"'))) throw Error('Old group bookmark lost a tier')
  }
  for(const tier of tierKeys){
    const rootURL=tierRoot(universe,tier)
    const list=page(rootURL)
    if(!tierMenu.includes('href="'+rootURL+'"')||list.split('data-entry').length!==51)throw Error('Incomplete tier')
    for(const group of groupKeys){
      const dest=rootURL+'/'+group
      if(!list.includes('href="'+dest+'"')||page(dest).split('data-entry').length!==11)throw Error('Incomplete group')
    }
  }
  if(members.length!==200||checklist.split('data-entry').length!==201)throw Error('Roster or generator drift')
  const summary={albums:0,bases:0,splashes:0,expressions:0}
  const rendered=[]
  for(const [entry,url] of members){
    const subject=entry.canonId??entry.identity
    const row=albumChecklist(registry,extras,game,subject)
    if(!row||!checklist.includes('href="'+url+'"')||seen.has(game+subject))throw Error('Invalid roster link')
    seen.add(game+subject)
    const looks=registry.actors.get(game+'_'+subject)
    const components=extras.members.get(game+'_'+subject)??[]
    if(row.bases!==11||row.splashes!==5||row.dates.length!==5||row.dates.some(x=>!x.paired))throw Error('Incomplete pair')
    if(row.faces!==11)throw Error('Missing face binding')
    summary.albums++
    summary.bases+=row.bases
    summary.splashes+=row.splashes
    summary.expressions+=row.faces
    roster.push(JSON.stringify({...row,url,search:undefined}))
    rendered.push('<tr><td><a href="'+url+'/base-art">'+escapeHTML(entry.name)+'</a> · <a href="'+tierRoot(universe,entry.tier)+'">'+tierTitle(entry.tier)+'</a> · <a href="'+url.slice(0,url.lastIndexOf('/'))+'">'+groupTitle(url.split('/')[4])+'</a></td><td>'+row.bases+'</td><td><a href="'+url+'/splash-art">'+row.splashes+'</a></td><td><a href="'+url+'/expressions">'+row.faces+'</a></td></tr>')
    for(const item of [...looks,...components]){
      if((registry.keys.get(item.objectKey)??extras.keys.get(item.objectKey))!==item)throw Error('Unserved media key')
      if(item.form==='splash'&&registry.ids.get(item.baseId)?.outputDigest!==item.baseDigest)throw Error('Orphan date')
      if(item.section==='expression' && (registry.ids.get(item.baseId)?.subject!==subject||registry.ids.get(item.baseId)?.slot!=='spring'))throw Error('Incorrect Spring emote')
      links++
    }
    if(audit){
      for(const tab of ['base-art','splash-art','expressions']){
        const doc=page(url+'/'+tab)
        if (/duo-splash|\/sprites|combat-sprite|outfit portraits|profile-crops|portrait-archive|sprite-source-archive/i.test(doc)) throw Error('Retired media resurfaced')
        const actual=new Set([...doc.matchAll(/\/_gallery\/album\/([^"\s]+)/g)].map(hit=>hit[1]))
        const expected=tab==='expressions'?components.filter(x=>x.section==='expression'):
          looks.filter(x=>x.form===(tab==='base-art'?'base':'splash'))
        // Authoring links may show the same subject's pinned standing inputs next to a quest scene.
        if (universe.slug==='high-fantasy' && tab==='splash-art') {
          for(const key of actual){
            const ref=registry.keys.get(key)
            if(ref?.game===game&&ref.subject===subject&&ref.form==='base')actual.delete(key)
          }
        }
        if(expected.some(x=>!actual.has(x.objectKey))||actual.size!==expected.length)throw Error(game+' '+tab+' link mismatch '+actual.size+'/'+expected.length)
        if(tab==='base-art'||tab==='splash-art'){
          if(row.dates.some(p=>!doc.includes('id="'+(tab==='base-art'?p.base:p.splash)+'"')||
            !doc.includes('href="'+url+(tab==='base-art'?'/splash-art#'+p.splash:'/base-art#'+p.base)+'"')))throw Error('Wrong date reference')
        }
        frames++
      }
    }
    if(audit && summary.albums%50===0)console.log({game,checked:summary.albums})
  }
  html.push('<h2><a href="'+home+'/checklist">'+escapeHTML(universe.title.replace(/^Uma\s+/i,''))+'</a></h2><table><tr><th>Album</th><th>Base Art</th><th>Splash Art</th><th>Spring expressions</th></tr>'+rendered.join('')+'</table>')
  console.log(game,summary)
}
if(!seen.size||initial!==pin())throw Error('No matching albums or changed selection')
function escapeHTML(value){return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
if(write||check){
  const base='http://127.0.0.1:'+Number(process.env.PORT??4323)
  const output={
    'checklist.jsonl':roster.sort().join('\n')+'\n',
    'checklist.html':'<!doctype html><html lang="en"><meta charset="utf-8"><title>Local album checklist</title><base href="'+base+'/"><style>body{margin:3% auto;width:90%;max-width:1020px;background:#f8f5ef;color:#233a31;font:16px system-ui}a{color:#195b49}table{width:100%;border-collapse:collapse}th,td{text-align:right;padding:8px;border-bottom:1px solid #c2cabb}th:first-child,td:first-child{text-align:left}</style><h1>Local album checklist</h1><p>Open an album in the local gallery. All 11 expressions share the current Spring base.</p>'+html.join('')+'</html>'
  }
  for(const [file,body] of Object.entries(output)){
    const dest=join(root,games.length ? universes.filter(u=>games.includes(u.slug)||games.includes(worldSlug(u))).map(worldSlug).sort().join('-')+'-'+file : file)
    const state=lstatSync(dest,{throwIfNoEntry:false})
    if(state&&!state.isFile())throw Error('Unsafe checklist')
    if(state&&readFileSync(dest,'utf8')===body)continue
    if(check)throw Error('Regenerate the current album checklist')
    const stage=dest+'.pending'
    writeFileSync(stage,body,{flag:'wx',flush:true})
    if(initial!==pin())throw Error('Catalog changed')
    renameSync(stage,dest)
    generated++
  }
}
if(!games.length && (links!==registry.ids.size+extras.ids.size || seen.size!==registry.actors.size))throw Error('Registry coverage drift')
console.log({albums:seen.size,links,generated,rendered:frames,remoteWrites:0})
