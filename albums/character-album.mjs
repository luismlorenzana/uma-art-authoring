// A character's own album (P181, from ChatGPT's characters/<key>/<version>/build-review.mjs): her approved outfits,
// her dialogue portraits with comparisons, and her overview sheets, built from her active version's manifest.json
// (and verification.json, for its numbers). Every word that varies is in that version's album.json: title, eyebrow,
// heading, intro, summary (lines with {placeholders}), links (HTML), outfitsNote, leadOutfit (shown first),
// approvedVersions and approvedOutfits (which looks read "Approved by owner" rather than "Accepted unchanged by
// owner"), defaults, referenceOutfit, pairs (compare shortcuts: [id, label, left, right]), overviewsIntro, overviews
// ([sheet, label]) and footer (HTML, with {placeholders}). The page is the only thing it writes. A character whose
// manifest has no dialogue portraits yet (no assets or faces, as in Uma Cyberpunk, P182) gets a looks-only album: her
// outfits with the same header and footer, and no tabs. Optional splashArt ({dir, text}) adds the shared collection’s
// own-character scenes as a tab to a dialogue album; dir is relative to this version, text supports expectedCount/intro.
import path from 'node:path'
import { escape, exists, fill, jsList, keepFlags, pageResult, readJson, readText, title } from './lib.mjs'
import { numberWord } from './dialogue-viewer.mjs'
import { CHARACTER_CSS } from './styles.mjs'
import { compactPortraitScript } from './compact-portraits.mjs'
import { farmBaseArtSlot, retiredFarmAlbumArt, retiredFarmAlbumOutfit } from '../src/farm-base-art.mjs'
import { baseArtGroups } from '../src/base-art-groups.mjs'
import { retiredFarmArt, retiredPajamaOutfit } from '../src/farm-night-art.mjs'
import { renderSplashContent } from './splash.mjs'
import { portraitFace, portraitReview, recordedExpressions } from './portrait-review.mjs'

export async function renderCharacterAlbum(versionDir, { farm = false } = {}) {
  const file = path.join(versionDir, 'review.html')
  const m = await readJson(path.join(versionDir, 'manifest.json'))
  if (farm) {
    const visible = asset => !retiredPajamaOutfit(asset.outfit) && !retiredFarmAlbumArt(asset)
    m.outfits = m.outfits?.filter(outfit => !retiredPajamaOutfit(outfit) && !retiredFarmAlbumOutfit(outfit))
    m.assets = m.assets?.filter(visible)
    m.fullBodyAssets = m.fullBodyAssets.filter(asset => !retiredFarmArt('farm-life', asset) && !retiredFarmAlbumArt(asset))
    if (Array.isArray(m.faces)) {
      const faces = new Set(m.assets?.flatMap(asset =>
        (asset.outputs ?? []).map(state => portraitFace(asset, state, m.faces)?.file)) ?? [])
      m.faces = m.faces.filter(face => faces.has(face.file))
    }
  }
  const v = (await exists(path.join(versionDir, 'verification.json'))) ? await readJson(path.join(versionDir, 'verification.json')) : {}
  const t = await readJson(path.join(versionDir, 'album.json'))
  const name = Object.values(m.characterNames ?? {})[0] ?? t.heading
  const dialoguePending = t.dialogueReviewPending === true
  const compact = t.compactPortraits === true
  const lead = t.leadOutfit ?? null
  const slot = outfit => farm ? farmBaseArtSlot(outfit) : undefined
  const looks = farm ? m.fullBodyAssets
    : [...m.fullBodyAssets].sort((a, b) => Number(b.outfit === lead) - Number(a.outfit === lead))
  const label = (a, fallback = title(a.outfit)) => slot(a.outfit)?.label ?? fallback
  const portraitOutfits = Array.isArray(m.assets) ? (m.outfits ?? []).filter(outfit => m.assets.some(asset => asset.outfit === outfit)) : []
  if (!portraitOutfits.length || !Array.isArray(m.faces)) {
    return renderLooksOnly({ file, m, v, t, name, looks, farm, label: a => label(a, a.title ?? undefined) })
  }
  const compactScript = compact ? await compactPortraitScript(versionDir, m) : ''
  const splashDir = t.splashArt ? path.resolve(versionDir, t.splashArt.dir) : null
  const splashContent = splashDir ? await renderSplashContent({ dir: splashDir, character: name, farm,
    prefix: path.relative(versionDir, splashDir).split(path.sep).join('/') + '/', text: t.splashArt.text ?? {} }) : null
  const splash = farm && splashContent?.count === 0 ? null : splashContent
  const tabs = jsList(splash ? ['outfits', 'dialogue', 'overviews', 'splash'] : ['outfits', 'dialogue', 'overviews'])
  const options = (items, selected) => items.map((x) => `<option value="${escape(x)}"${x === selected ? ' selected' : ''}>${title(x)}</option>`).join('')
  const data = { assets: m.assets, faces: m.faces, outfits: portraitOutfits, expressions: m.expressions, fullBody: m.fullBodyAssets }
  const values = { fullBody: m.fullBodyAssets.length, faces: m.faces.length, outfits: m.outfits.length, expressions: m.expressions.length, verification: v }
  const d = { outfit: portraitOutfits[0], expression: 'neutral', reference: 'neutral', referenceExpression: m.expressions[1] ?? 'neutral', ...(t.defaults ?? {}) }
  if (!portraitOutfits.includes(d.outfit)) d.outfit = portraitOutfits[0]
  const ref = portraitOutfits.includes(t.referenceOutfit) ? t.referenceOutfit : portraitOutfits[0]
  if (d.reference !== 'neutral' && d.reference !== 'expression') d.reference = ref
  const approvedVersions = t.approvedVersions ?? [], approvedOutfits = t.approvedOutfits ?? []
  const pairs = t.pairs ?? [], overviews = t.overviews ?? []
  const width = m.assets[0]?.width ?? 525, height = m.assets[0]?.height ?? 700, face = m.faces[0]?.width ?? 224
  const sixteen = numberWord(m.expressions.length)
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(t.title)}</title><style>
${CHARACTER_CSS}${splash ? splash.css + '.splash-caption .badge{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:#4e6947;background:#e7eddf;padding:4px 6px;border-radius:4px}' : ''}
</style></head><body><main><div class="eyebrow">${escape(t.eyebrow)}</div><h1>${escape(t.heading)}</h1><p>${t.intro}</p><div class="summary">${(t.summary ?? []).map((s) => `<span>${fill(s, values)}</span>`).join('')}</div><p class="links">${t.links ?? ''}</p>
<nav aria-label="Review sections"><button type="button" id="tab-outfits" aria-selected="true">Outfits</button><button type="button" id="tab-dialogue" aria-selected="false">Dialogue &amp; Expressions</button><button type="button" id="tab-overviews" aria-selected="false">Overview Sheets</button>${splash ? `<button type="button" id="tab-splash" aria-selected="false">Splash Art · ${splash.count}</button>` : ''}</nav>
<section class="panel" id="panel-outfits"><p class="small">${t.outfitsNote ?? ''}</p>${outfitGrids(looks, farm, a => `<article class="look" id="look-${a.outfit}"><figure><a href="${a.image}" target="_blank" rel="noopener"><img src="${a.image}" loading="lazy" alt="${escape(name)} ${escape(label(a))} approved outfit"></a><figcaption><strong>${escape(label(a))}</strong><span class="status">${a.ownerApproved || a.approval?.status === 'approved' ? (approvedVersions.includes(a.sourceVersion) ? 'Approved by owner' : 'Accepted unchanged by owner') : (a.reviewStatus ?? 'Awaiting owner review')}</span>${a.previousImage ? `<a href="${a.previousImage}" target="_blank" rel="noopener">Previous look</a> · ` : ''}<a href="${a.image}" target="_blank" rel="noopener">Full PNG</a>${a.prompt ? ` · <a href="${a.prompt}" target="_blank" rel="noopener">Exact prompt</a>` : ''}${portraitOutfits.includes(a.outfit) ? `<br><a href="#dialogue" class="open-dialogue" data-outfit="${a.outfit}">View dialogue expressions</a>` : ''}</figcaption></figure></article>`)}</section>
<section class="panel" id="panel-dialogue" hidden><div class="controls"><label>Outfit<select id="outfit">${options(portraitOutfits, d.outfit)}</select></label><label>Expression<select id="expression">${options(m.expressions, d.expression)}</select></label><label>Reference<select id="reference"><option value="neutral">This outfit · neutral</option><option value="${ref}">${title(ref)} · same expression</option><option value="expression">Compare another expression</option></select></label><label id="reference-expression-label" hidden>Compare with<select id="reference-expression">${options(m.expressions, d.referenceExpression)}</select></label><label>Width<select id="size"><option value="300">300 px · dialogue</option><option value="240">240 px · phone</option><option value="${width}">${width} px · native</option></select></label></div>
<div class="controls"><button type="button" id="previous-outfit">Previous outfit</button><button type="button" id="next-outfit">Next outfit</button><button type="button" id="previous-expression">Previous expression</button><button type="button" id="next-expression">Next expression</button><label><input type="checkbox" id="mask-toggle"> Show edited area</label></div><div class="shortcuts"><span class="small">Compare:</span>${pairs.map(([id, label]) => `<button type="button" id="${id}">${escape(label)}</button>`).join('')}</div>
<div class="pair" id="pair" style="--portrait-width:300px">${['left', 'right'].map((s) => `<figure class="portrait-card"><div class="portrait"><img id="${s}-image" alt="Dialogue portrait"><div class="mask" id="${s}-mask" hidden></div></div><figcaption><strong id="${s}-title"></strong><span class="status" id="${s}-status"></span><a id="${s}-png" target="_blank" rel="noopener" href="#">Portrait PNG</a> · <a id="${s}-source" target="_blank" rel="noopener" href="#">Full-body source</a></figcaption></figure>`).join('')}</div><div class="note" id="evidence" aria-live="polite"></div><p class="links" id="face-links" hidden><a id="face-link" target="_blank" rel="noopener" href="#">Transparent face layer</a> · <a id="mask-link" target="_blank" rel="noopener" href="#">Saved alpha mask</a> · <a id="face-prompt" target="_blank" rel="noopener" href="#">Exact face-edit prompt</a></p>
${compact ? (t.portraitSheets ?? []).map(([image, label]) => `<details><summary>${escape(label)}</summary><a href="${escape(image)}" target="_blank" rel="noopener"><img class="board" src="${escape(image)}" loading="lazy" alt="${escape(label)}"></a></details>`).join('') : `<details><summary>Recorded expression reviews for this outfit</summary><a id="portraits-board-link" target="_blank" rel="noopener" href="#"><img class="board" id="portraits-board" loading="lazy" alt="${title(sixteen)} dialogue portraits"></a></details><details><summary>Native face detail for this outfit</summary><a id="faces-board-link" target="_blank" rel="noopener" href="#"><img class="board" id="faces-board" loading="lazy" alt="${title(sixteen)} native face details"></a></details>`}</section>
<section class="panel" id="panel-overviews" hidden><h2>Whole-set review</h2><p class="small">${t.overviewsIntro ?? ''}</p>${overviews.map(([key, label]) => `<details open><summary>${label}</summary><a href="review/${key}.png" target="_blank" rel="noopener"><img class="board" src="review/${key}.png" loading="lazy" alt="${label}"></a></details>`).join('')}</section>
${splash ? `<section class="panel" id="panel-splash" hidden>${splash.markup}</section>` : ''}${fill(t.footer ?? '', values)}
<script>
${compactScript}const data=${JSON.stringify(data)};
const portraitFace=${portraitFace.toString()},portraitReview=${portraitReview.toString()},recordedExpressions=${recordedExpressions.toString()};
const el=id=>document.getElementById(id),title=s=>s.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
function openTab(name){for(const key of ${tabs}){el('panel-'+key).hidden=key!==name;el('tab-'+key).setAttribute('aria-selected',String(key===name));}location.hash=name;}
function show(side,asset,expression){const review=portraitReview(asset,expression),state=review.state;expression=review.expression;const image=state?.image??asset.base;${compact ? `const imageEl=el(side+'-image'),token=++portraitSequence[side];imageEl.dataset.pending='true';imageEl.dataset.exact='false';el(side+'-png').hidden=true;imageEl.src=asset.base;renderPortrait(asset,state,portraitFace(asset,state,data.faces)).then(rendered=>{if(token!==portraitSequence[side])return;imageEl.src=rendered.url;imageEl.dataset.rgbaSha256=rendered.hash;imageEl.dataset.expectedSha256=rendered.expected;imageEl.dataset.exact='true';imageEl.dataset.pending='false';const link=el(side+'-png');link.href=state?rendered.url:asset.base;link.download=asset.character+'-'+asset.outfit+'-'+expression+'.png';link.hidden=false;}).catch(error=>{if(token!==portraitSequence[side])return;imageEl.dataset.pending='false';el(side+'-status').textContent='Could not load portrait: '+error.message;});` : `el(side+'-image').src=image;`}el(side+'-image').alt='${name} · '+asset.outfit+' · '+expression;el(side+'-title').textContent=title(asset.outfit)+' · '+title(expression);el(side+'-png').href=image;el(side+'-source').href=asset.sourceImage;el(side+'-status').textContent=review.missing?'No recorded '+title(review.requested)+' review for '+title(asset.outfit)+'. Neutral shown.':${dialoguePending ? JSON.stringify('Dialogue candidate · awaiting owner review') : "review.ownerApproved?("+jsList(approvedOutfits)+".includes(asset.outfit)?'Approved by owner':'Accepted unchanged by owner'):'Portrait state · awaiting owner review'"};const mask=el(side+'-mask'),position=state?.position??asset.position;mask.hidden=!state;Object.assign(mask.style,{left:(position.x/${width}*100)+'%',top:(position.y/${height}*100)+'%',width:(${face}/${width}*100)+'%'});mask.style.maskImage=state?'url('+state.mask+')':'none';mask.style.webkitMaskImage=mask.style.maskImage;}
function syncExpressions(asset){const values=recordedExpressions(asset,data.expressions);for(const id of ['expression','reference-expression']){const control=el(id),selected=control.value;control.innerHTML=values.map(e=>'<option value="'+e+'">'+title(e)+'</option>').join('');control.value=values.includes(selected)?selected:'neutral';}for(const [id,left,right] of [${pairs.map(([id, , left, right]) => jsList([id, left, right])).join(',')}])el(id).disabled=!values.includes(left)||!values.includes(right);}
function update(){const outfit=el('outfit').value,selected=data.assets.find(a=>a.outfit===outfit);syncExpressions(selected);const expression=el('expression').value,mode=el('reference').value,reference=mode==='${ref}'?data.assets.find(a=>a.outfit==='${ref}'):selected,leftExpression=mode==='neutral'?'neutral':mode==='expression'?el('reference-expression').value:expression;show('left',reference,leftExpression);show('right',selected,expression);el('reference-expression-label').hidden=mode!=='expression';el('pair').classList.toggle('show-mask',el('mask-toggle').checked);const face=portraitFace(selected,portraitReview(selected,expression).state,data.faces);el('face-links').hidden=!face;el('face-link').href=face?face.file:'#';el('mask-link').href=face?face.mask:'#';el('face-prompt').href=face?face.prompt:'#';el('evidence').textContent='${name} · '+title(outfit)+' · '+title(expression)+(${dialoguePending ? JSON.stringify(' · Dialogue candidate for review. ') : "portraitReview(selected,expression).ownerApproved?("+jsList(approvedOutfits)+".includes(selected.outfit)?' · Approved by owner. ':' · Accepted unchanged. '):' · Portrait state for review. '"})+(expression==='neutral'?'Original native crop, unchanged.':face?.outfitScope?'Face layer fitted to this outfit.':'Shared face layer placed on this outfit.');${compact ? '' : `for(const [key,kind] of [['portraits','portraits'],['faces','faces']]){const board='review/'+outfit+'-'+kind+'.png';el(key+'-board').src=board;el(key+'-board-link').href=board;}`}}
el('outfit').value='${d.outfit}';el('expression').value='${d.expression}';el('reference').value='${d.reference}';el('reference-expression').value='${d.referenceExpression}';for(const id of ['outfit','expression','reference','reference-expression','mask-toggle'])el(id).addEventListener('change',update);el('size').addEventListener('change',function(){el('pair').style.setProperty('--portrait-width',this.value+'px');});for(const name of ${tabs})el('tab-'+name).addEventListener('click',()=>openTab(name));for(const link of document.querySelectorAll('.open-dialogue'))link.addEventListener('click',()=>{el('outfit').value=link.dataset.outfit;update();openTab('dialogue');});for(const [id,control,values,step] of [['previous-outfit','outfit',data.outfits,-1],['next-outfit','outfit',data.outfits,1],['previous-expression','expression',data.expressions,-1],['next-expression','expression',data.expressions,1]])el(id).addEventListener('click',()=>{const available=control==='expression'?recordedExpressions(data.assets.find(a=>a.outfit===el('outfit').value),values):values;const i=available.indexOf(el(control).value);el(control).value=available[(i+step+available.length)%available.length];update();});for(const [id,left,right] of [${pairs.map(([id, , left, right]) => jsList([id, left, right])).join(',')}])el(id).addEventListener('click',()=>{el('reference').value='expression';el('reference-expression').value=left;el('expression').value=right;update();});update();openTab(${tabs}.includes(location.hash.slice(1))?location.hash.slice(1):'outfits');
</script></main></body></html>`
  return pageResult(file, keepFlags(html, await readText(file)))
}

/** A character's album when she has looks but no dialogue portraits yet: her outfits, lead outfit first. */
async function renderLooksOnly({ file, m, v, t, name, looks, farm, label }) {
  const values = { fullBody: m.fullBodyAssets.length, outfits: (m.outfits ?? []).length, verification: v }
  const approvedVersions = t.approvedVersions ?? []
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(t.title)}</title><style>
${CHARACTER_CSS}
</style></head><body><main><div class="eyebrow">${escape(t.eyebrow)}</div><h1>${escape(t.heading)}</h1><p>${t.intro}</p><div class="summary">${(t.summary ?? []).map((s) => `<span>${fill(s, values)}</span>`).join('')}</div><p class="links">${t.links ?? ''}</p>
<section class="panel" id="panel-outfits"><p class="small">${t.outfitsNote ?? ''}</p>${outfitGrids(looks, farm, a => `<article class="look" id="look-${a.outfit}"><figure><a href="${a.image}" target="_blank" rel="noopener"><img src="${a.image}" loading="lazy" alt="${escape(name)} ${escape(label(a))} approved outfit"></a><figcaption><strong>${escape(label(a))}</strong><span class="status">${a.ownerApproved || a.approval?.status === 'approved' ? (approvedVersions.includes(a.sourceVersion) ? 'Approved by owner' : 'Accepted unchanged by owner') : (a.reviewStatus ?? 'Awaiting owner review')}</span><a href="${a.image}" target="_blank" rel="noopener">Full PNG</a>${a.prompt ? ` · <a href="${a.prompt}" target="_blank" rel="noopener">Exact prompt</a>` : ''}</figcaption></figure></article>`)}</section>
${fill(t.footer ?? '', values)}
</main></body></html>`
  return pageResult(file, keepFlags(html, await readText(file)))
}

function outfitGrids(looks, farm, card) {
  const grid = list => list.length ? '<div class="grid">' + list.map(card).join('') + '</div>' : ''
  return farm ? baseArtGroups('farm-life', looks).map(({ title, works }) =>
    `<section aria-label="${title}"><h2>${title}</h2>${grid(works)}</section>`).join('') : grid(looks)
}
