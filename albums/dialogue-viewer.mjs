// The dialogue portrait viewer (P181, from ChatGPT's dialogue-portraits/viewer.mjs): pick a character, outfit and
// expression, compare with a reference, see the edited area. Everything comes from the collection's `manifest.json`;
// the words that vary (its intro, the default selection, where the overview sheets are) come from its `album.json`.
import path from 'node:path'
import { escape, fill, readJson, title } from './lib.mjs'
import { DIALOGUE_CSS } from './styles.mjs'
import { portraitReview, recordedExpressions } from './portrait-review.mjs'
import { retiredFarmAlbumOutfit } from '../src/farm-base-art.mjs'

/**
 * Renders the viewer for the dialogue portrait collection in `dir`; `prefix` is that folder seen from the page it
 * goes in (`''` on its own page, `'../dialogue-portraits/'` in the album). `text` is `album.json`'s `viewer`:
 * `intro` (HTML, with {states}, {outfits}, {expressions}), `defaults` ({character, outfit, expression, reference}),
 * `referenceOutfit` (the outfit compared against, e.g. spring), `boardDir` (where the overview sheets are) and
 * `faceSize` (the face layers' width, when the manifest doesn't say).
 */
export async function renderDialogueViewer({ dir, prefix = '', text = {}, farm = false }) {
  const manifest = await readJson(path.join(dir, 'manifest.json'))
  if (farm) {
    manifest.assets = manifest.assets.filter(asset => !retiredFarmAlbumOutfit(asset.outfit))
    const characters = new Set(manifest.assets.map(asset => asset.character))
    manifest.characterNames = Object.fromEntries(Object.entries(manifest.characterNames).filter(([id]) => characters.has(id)))
    const outfits = new Set(manifest.assets.map(asset => asset.outfit))
    manifest.outfits = manifest.outfits.filter(outfit => outfits.has(outfit))
    manifest.faces = manifest.faces.filter(face => characters.has(face.character) &&
      (!face.outfitScope || face.outfitScope.some(outfit => outfits.has(outfit))))
  }
  const file = (f) => path.posix.normalize(prefix + f)
  const assets = manifest.assets.map((a) => ({
    character: a.character, name: a.name, outfit: a.outfit, title: title(a.outfit), base: file(a.base), sourceImage: file(a.sourceImage), position: a.position,
    neutralOwnerApproved: a.neutralOwnerApproved,
    reviewBoard: a.reviewBoard && file(a.reviewBoard),
    outputs: a.outputs.map((o) => ({
      expression: o.expression, image: o.image && file(o.image), face: o.face && file(o.face), mask: o.mask && file(o.mask),
      position: o.position, ownerApproved: o.ownerApproved, reviewStatus: o.reviewStatus,
    })),
  }))
  const faces = manifest.faces.map((f) => ({ character: f.character, expression: f.expression, file: file(f.file), prompt: file(f.prompt), outfitScope: f.outfitScope }))
  const data = { assets, faces, outfits: manifest.outfits, expressions: manifest.expressions, names: manifest.characterNames, prefix }
  const counts = { states: manifest.assets.reduce((n, a) => n + 1 + a.outputs.length, 0), outfits: manifest.outfits.length, expressions: manifest.expressions.length }
  const requestedRef = text.referenceOutfit ?? 'spring'
  const ref = farm && retiredFarmAlbumOutfit(requestedRef) ? manifest.outfits[0] ?? 'spring' : requestedRef
  const d = { reference: ref, ...(text.defaults ?? {}) }
  if (farm && retiredFarmAlbumOutfit(d.reference)) d.reference = ref
  if (farm && retiredFarmAlbumOutfit(d.outfit)) d.outfit = undefined
  if (farm && !Object.hasOwn(manifest.characterNames, d.character)) d.character = undefined
  const width = manifest.assets[0]?.width ?? 525, height = manifest.assets[0]?.height ?? 700, face = manifest.faces[0]?.width ?? text.faceSize ?? 224
  const boardDir = text.boardDir ?? ''
  const css = DIALOGUE_CSS + '.dialogue-library .dlg-face-overlay{position:absolute;height:auto;pointer-events:none}'
  if (farm && !assets.length) return { css, markup: '<section class="dialogue-library" aria-label="Dialogue portraits"><h2>Dialogue Portraits</h2><p>No active portraits.</p></section>', script: '', data, states: 0 }
  const markup = `<section class="dialogue-library" aria-label="Dialogue portraits"><h2>Dialogue Portraits</h2><p>${fill(text.intro ?? '<strong>{states} portrait states</strong>', counts)}</p><p class="dlg-links"><a href="${file('README.md')}">Notes and files</a> · <a href="${file('manifest.json')}">Portrait manifest</a> · <a href="${file('verification.json')}">Pixel verification</a></p>
 <div class="dlg-controls"><label>Character<select id="dlg-character">${Object.entries(manifest.characterNames).map(([key, name]) => `<option value="${key}">${escape(name)}</option>`).join('')}</select></label><label>Outfit<select id="dlg-outfit">${manifest.outfits.map((o) => `<option value="${o}">${title(o)}</option>`).join('')}</select></label><label>Expression<select id="dlg-expression">${manifest.expressions.map((e) => `<option value="${e}">${title(e)}</option>`).join('')}</select></label><label>Reference<select id="dlg-reference"><option value="${ref}">${title(ref)} · same expression</option><option value="neutral">This outfit · neutral</option></select></label><label>Width<select id="dlg-size"><option value="300">300 px · dialogue</option><option value="240">240 px · phone</option><option value="${width}">${width} px · native</option></select></label></div>
 <div class="dlg-controls"><button type="button" id="dlg-prev-outfit">Previous outfit</button><button type="button" id="dlg-next-outfit">Next outfit</button><button type="button" id="dlg-prev-expression">Previous expression</button><button type="button" id="dlg-next-expression">Next expression</button><label><input type="checkbox" id="dlg-mask-toggle"> Show edited area</label></div>
 <div class="dlg-pair" id="dlg-pair" style="--dlg-width:300px">${['left', 'right'].map((id) => `<figure class="dlg-card"><div class="dlg-portrait"><img class="dlg-image" id="dlg-${id}-image" alt="Dialogue portrait"><img class="dlg-face-overlay" id="dlg-${id}-overlay" alt="" hidden><div class="dlg-mask" id="dlg-${id}-mask" hidden></div></div><figcaption><strong id="dlg-${id}-title"></strong><span class="dlg-status" id="dlg-${id}-status"></span><a id="dlg-${id}-png" href="#" target="_blank" rel="noopener">Portrait PNG</a> · <a id="dlg-${id}-source" href="#" target="_blank" rel="noopener">Approved outfit</a></figcaption></figure>`).join('')}</div>
 <div class="dlg-evidence" id="dlg-evidence" aria-live="polite"></div><p class="dlg-links" id="dlg-face-links"><a id="dlg-face" href="#" target="_blank" rel="noopener">Shared face layer</a> · <a id="dlg-prompt" href="#" target="_blank" rel="noopener">Exact expression prompt</a></p><details><summary>Recorded expression reviews for this outfit</summary><a id="dlg-board-link" href="#" target="_blank" rel="noopener"><img class="dlg-board" id="dlg-board" alt="All ${numberWord(manifest.expressions.length)} expressions for the selected outfit" loading="lazy"></a></details></section>`
  const script = `(()=>{const portraitReview=${portraitReview.toString()},recordedExpressions=${recordedExpressions.toString()};const data=${JSON.stringify(data)};const el=id=>document.getElementById(id);const title=s=>s.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
 function show(side,asset,expression,label){
  const review=portraitReview(asset,expression),state=review.state,position=state?.position??asset.position;
  expression=review.expression;
  const image=state?.image||asset.base,overlay=el('dlg-'+side+'-overlay'),png=el('dlg-'+side+'-png');
  const picture=el('dlg-'+side+'-image');
  picture.src=image;
  picture.alt=asset.name+' · '+title(asset.outfit)+' · '+title(expression);
  el('dlg-'+side+'-title').textContent=label+' · '+title(expression);
  el('dlg-'+side+'-status').textContent=review.missing?'No recorded '+title(review.requested)+' review. Neutral shown.':state?(review.ownerApproved?'Approved by owner':state.reviewStatus??'Awaiting owner review'):asset.neutralOwnerApproved?'Approved portrait':'New native crop · ready for review';
  overlay.hidden=!(state?.face&&!state.image&&position);
  if(!overlay.hidden)overlay.src=state.face;
  png.hidden=!overlay.hidden;
  png.href=image;
  el('dlg-'+side+'-source').href=asset.sourceImage;
  const mask=el('dlg-'+side+'-mask');
  mask.hidden=!(state?.mask&&position);
  if(position){
   const fit={left:(position.x/${width}*100)+'%',top:(position.y/${height}*100)+'%',width:(${face}/${width}*100)+'%'};
   Object.assign(overlay.style,fit);
   Object.assign(mask.style,fit);
  }
  mask.style.maskImage=state?.mask?'url('+state.mask+')':'none';
  mask.style.webkitMaskImage=mask.style.maskImage;
 }
 function update(){const character=el('dlg-character').value,outfitControl=el('dlg-outfit'),previous=outfitControl.value,outfits=data.outfits.filter(o=>data.assets.some(a=>a.character===character&&a.outfit===o));outfitControl.innerHTML=outfits.map(o=>'<option value="'+o+'">'+title(o)+'</option>').join('');outfitControl.value=outfits.includes(previous)?previous:outfits[0];const outfit=outfitControl.value,selected=data.assets.find(a=>a.character===character&&a.outfit===outfit),control=el('dlg-expression'),before=control.value,values=recordedExpressions(selected,data.expressions);control.innerHTML=values.map(e=>'<option value="'+e+'">'+title(e)+'</option>').join('');control.value=values.includes(before)?before:'neutral';const expression=control.value,mode=el('dlg-reference').value,reference=mode==='neutral'?selected:data.assets.find(a=>a.character===character&&a.outfit==='${ref}')??selected;show('left',reference,mode==='neutral'?'neutral':expression,mode==='neutral'?'Neutral reference':title(reference.outfit)+' reference');show('right',selected,expression,title(outfit));el('dlg-pair').classList.toggle('dlg-show-mask',el('dlg-mask-toggle').checked);el('dlg-face-links').hidden=expression==='neutral';const state=portraitReview(selected,expression).state;const face=state?.face?data.faces.find(f=>f.file===state.face):data.faces.find(f=>f.character===character&&f.expression===expression&&(!f.outfitScope||f.outfitScope.includes(outfit)));el('dlg-face').href=face?.file??'#';el('dlg-prompt').href=face?.prompt??'#';el('dlg-evidence').textContent=expression==='neutral'?'Native crops from the approved full-body art.':'The '+title(expression)+' face layer is reused unchanged. Review its recorded state approval above; pixel and mask checks remain separate.';const board=selected.reviewBoard??data.prefix+'${boardDir}'+character+'-'+outfit+'-portraits.png';el('dlg-board').src=board;el('dlg-board-link').parentElement.hidden=selected.outputs.length===0&&!selected.position;el('dlg-board-link').href=board;}
 el('dlg-character').value='${d.character ?? Object.keys(manifest.characterNames)[0]}';el('dlg-outfit').value='${d.outfit ?? manifest.outfits[0]}';el('dlg-expression').value='${d.expression ?? 'happy'}';el('dlg-reference').value='${d.reference}';for(const id of ['dlg-character','dlg-outfit','dlg-expression','dlg-reference','dlg-mask-toggle'])el(id).addEventListener('change',update);el('dlg-size').addEventListener('change',function(){el('dlg-pair').style.setProperty('--dlg-width',this.value+'px');});for(const [id,control,values,step]of[['dlg-prev-outfit','dlg-outfit',data.outfits,-1],['dlg-next-outfit','dlg-outfit',data.outfits,1],['dlg-prev-expression','dlg-expression',data.expressions,-1],['dlg-next-expression','dlg-expression',data.expressions,1]])el(id).addEventListener('click',()=>{const select=el(control),available=control==='dlg-expression'?recordedExpressions(data.assets.find(a=>a.character===el('dlg-character').value&&a.outfit===el('dlg-outfit').value),values):control==='dlg-outfit'?values.filter(o=>data.assets.some(a=>a.character===el('dlg-character').value&&a.outfit===o)):values,index=available.indexOf(select.value);select.value=available[(index+step+available.length)%available.length];update();});update();})();`
  return { css, markup, script, data, states: counts.states }
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
/** 16 is "sixteen", as the pages say it; past twenty, the digits. */
export const numberWord = (n) => WORDS[n] ?? String(n)
