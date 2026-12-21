export const FARM_PRIVATE_ALBUM = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Farm splash comparison</title><link rel="stylesheet" href="/style.css"><script type="module" src="/album.js"></script></head>
<body><main>
<h1>Farm splash comparison</h1>
<div class="controls">
<label>Search <input id="search" type="search" placeholder="Character or scene"></label>
<label>Scene <select id="scene"></select></label>
<button id="prev" type="button">Previous</button><button id="next" type="button">Next</button>
</div>
<div class="comparison">
<section><h2>Standard splash</h2><img id="standard" alt="Standard splash"><a id="download" download>Save standard image</a></section>
<section><h2>Private splash</h2><div class="picture"><img id="variant" alt="Private splash" hidden><p id="empty">No matching PNG</p></div>
<div class="controls"><label class="upload">Import PNG <input id="import" type="file" accept="image/png,.png"></label>
<button id="approve" type="button" disabled>Approve current image</button></div>
<p>Manual copy path <code id="path"></code></p></section>
</div><p role="status" id="status" aria-live="polite"></p>
</main></body></html>`

export const FARM_PRIVATE_ALBUM_CSS = `
:root{color-scheme:dark;font:16px system-ui;color:#f0ebe3;background:#171d21}*{box-sizing:border-box}
main{max-width:1500px;margin:auto;padding:1rem 1.4rem}h1{margin:.2rem 0 1rem}h2{font-size:1rem;margin:0 0 .6rem}
.controls,.comparison{display:flex;gap:.7rem;align-items:end;flex-wrap:wrap}.comparison{margin-top:1rem;align-items:stretch}
label{display:grid;gap:.25rem}input,select,button{font:inherit;max-width:100%;padding:.55rem;border-radius:.35rem;border:1px solid #67757b;background:#20282d;color:#f0ebe3}
button{cursor:pointer}button:disabled{cursor:default;opacity:.5}section{min-width:260px;flex:1;background:#222a2e;border-radius:.75rem;padding:1rem}
a{color:#f0c58d;display:inline-block;margin-top:.7rem}img,.picture{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#121719;border-radius:.3rem}
.picture{display:grid;place-items:center;margin-bottom:.7rem}.picture>*{grid-area:1/1}img[hidden],p[hidden]{display:none}code{overflow-wrap:anywhere;color:#f0c58d}
`

export const FARM_PRIVATE_ALBUM_JS = `
const byId = id => document.getElementById(id)
const scene = byId('scene'), search = byId('search'), status = byId('status')
const standard = byId('standard'), variant = byId('variant'), empty = byId('empty')
const importFile = byId('import'), approve = byId('approve'), download = byId('download')
const prev = byId('prev'), next = byId('next')
const list = await fetch('/items').then(res => res.json())
let rendered = '', revision = 0
const say = text => { status.textContent = text }
async function show() {
  const item = list.find(row => row.slot === scene.value)
  const slot = item?.slot ?? ''
  const stamp = ++revision
  if (rendered !== slot) {
    rendered = slot
    standard.removeAttribute('src')
    variant.removeAttribute('src')
    variant.hidden = empty.hidden = true
  }
  approve.disabled = true
  importFile.disabled = !item
  prev.disabled = scene.selectedIndex <= 0
  next.disabled = scene.selectedIndex < 0 || scene.selectedIndex + 1 >= scene.length
  byId('path').textContent = item?.privateFile ?? ''
  download.hidden = !item
  if (!item) { say('No matching scenes'); return }
  const source = '/source/' + slot
  if (standard.getAttribute('src') !== source) standard.src = source
  download.href = source
  download.download = item.id + '.webp'
  try {
    const response = await fetch('/state/' + slot)
    const state = await response.json()
    if (stamp !== revision) return
    variant.hidden = !state.present
    empty.hidden = state.present
    empty.textContent = state.invalid ? 'PNG has the wrong size or format' : 'No matching PNG'
    if (state.present) variant.src = '/variant/' + slot + '?v=' + stamp
    approve.disabled = !state.present || state.approved
    say((state.approved ? 'Approved' : state.present ? 'Ready for review' : 'Waiting for a private PNG') + ' · ' + item.width + ' × ' + item.height)
  } catch { if (stamp === revision) say('Could not load this slot') }
}
function filter() {
  const prior = scene.value, query = search.value.trim().toLowerCase()
  scene.replaceChildren(...list.filter(item => (item.character + ' ' + item.title + ' ' + item.id).toLowerCase().includes(query)).map(item => {
    const option = document.createElement('option')
    option.value = item.slot
    option.textContent = item.character + ' · ' + item.title
    return option
  }))
  if ([...scene.options].some(option => option.value === prior)) scene.value = prior
  void show()
}
async function update(action, body, slot = scene.value) {
  if (!slot) return
  approve.disabled = importFile.disabled = true
  try {
    const response = await fetch('/' + action + '/' + slot, { method: 'POST', headers: body ? { 'Content-Type': 'image/png' } : {}, body })
    if (!response.ok) throw Error('Request failed')
    if (scene.value === slot) await show()
  } catch {
    if (scene.value === slot) { await show(); say(action === 'import' ? 'Choose a PNG matching the standard dimensions.' : 'Could not approve this PNG.') }
  }
}
search.addEventListener('input', filter)
scene.addEventListener('change', show)
prev.addEventListener('click', () => { scene.selectedIndex--; void show() })
next.addEventListener('click', () => { scene.selectedIndex++; void show() })
importFile.addEventListener('change', () => {
  const [file] = importFile.files
  if (file) void update('import', file)
  importFile.value = ''
})
approve.addEventListener('click', () => void update('approve'))
filter()
`
