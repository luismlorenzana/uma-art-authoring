import { DATE_LOOKS, ART_LABELS } from './art-address.js'
import type { LocalAlbums } from './album-registry.js'
import type { AlbumComponents } from './album-components.js'
import type { ArtUniverse } from './art-taxonomy.js'

/** An expression is shared once per actor. Only selected source roles are counted. */
export function albumChecklist(db:LocalAlbums,extras:AlbumComponents|undefined,game:ArtUniverse,subject:string){
  const key=game+'_'+subject
  const rows=db.actors.get(key)
  if(!rows)return
  const bases=rows.filter(x=>x.form==='base')
  const media=extras?.members.get(key)
  const dates=DATE_LOOKS.map(slot=>{
    const base=db.select({game,subject,slot,section:'date',form:'base'})
    const scene=db.select({game,subject,slot,section:'date',form:'splash'})
    return {slot,label:ART_LABELS.date[slot],base:base?.id,splash:scene?.id,
      paired:!!base && !!scene && scene.baseDigest===base.outputDigest && scene.baseId===base.id}
  })
  return {game,subject, bases:bases.length, dates, splashes:rows.filter(x=>x.form==='splash').length,
    faces:media?.filter(x=>x.role==='shared-emote').length,
    search:[subject,...dates.map(x=>x.label),...rows.flatMap(x=>[x.id,x.slot,x.legacyOutfit]),...(media??[]).map(x=>x.id)].join(' ')}
}
