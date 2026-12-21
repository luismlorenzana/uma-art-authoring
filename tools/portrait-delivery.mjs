import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { content } from '../paths.mjs'
import { sha256 } from '../src/lib.ts'
import { contentDestination, normalSourceFile } from '../src/private-art.ts'
import { currentWorkspaceFile } from '../src/workspace-layout.mjs'
import { encodePortraitPNG } from '../albums/encode-portrait-png.mjs'
import { composePortraitRGBA, decodePortraitPNG } from '../albums/portrait-pixels.mjs'
import { countProtectedPixelChanges, planPortraitDelivery, portraitWindow, samePortrait } from '../albums/portrait-delivery.mjs'

const usage = 'node --import tsx tools/portrait-delivery.mjs art-review|review|check --manifest <study.json> [--approved]'
const json = path => JSON.parse(readFileSync(normalSourceFile(content, path), 'utf8'))
const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const id = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)

async function pinned(root, pin, label) {
  if (typeof pin?.path !== 'string' || !hash(pin.sha256)) throw Error(label + ' needs a path and SHA-256')
  const path = normalSourceFile(content, currentWorkspaceFile(content, resolve(root, pin.path)))
  const bytes = readFileSync(path)
  if (sha256(bytes) !== pin.sha256) throw Error(label + ' SHA-256 mismatch')
  return { path, bytes, image: await decodePortraitPNG(bytes) }
}

const escape = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const href = (root, path) => relative(root, path).split(/[\\/]/).map(encodeURIComponent).join('/')

function writeNewOrSame(path, bytes) {
  const destination = contentDestination(content, path)
  try {
    writeFileSync(destination, bytes, { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    if (!readFileSync(normalSourceFile(content, destination)).equals(Buffer.from(bytes))) {
      throw Error('A different artifact already exists. Start a new version for a revised study.')
    }
  }
}

function faceZoom(portrait, window, name) {
  const { x, y, width, height } = window
  const style = `--w:${100 * portrait.image.width / width}%;--x:${-100 * x / width}%;--y:${-100 * y / height}%;--ratio:${width}/${height}`
  return `<div class="zoom" style="${style}"><img src="${portrait.url}" alt="${name} face zoom" loading="lazy"></div>`
}

function artReviewPage(title, rows) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} · Art review</title><style>
body{margin:2rem auto;max-width:64rem;padding:0 1rem;background:#f8f5f0;color:#222;font:16px system-ui}
section{border-top:1px solid #b9aaa0;padding:1rem 0 2rem} fieldset{border:0;padding:0;margin:.75rem 0} legend{font-weight:600}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin:.75rem 0;align-items:start}
figure{margin:0;max-width:22rem} img{display:block;width:100%;height:auto} figcaption{margin:.4rem 0}
nav ul{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem;padding:0;list-style:none}
.zoom{max-width:22rem;overflow:hidden;position:relative;aspect-ratio:var(--ratio)}
.zoom img{position:absolute;width:var(--w);height:auto;left:var(--x);top:var(--y);max-width:none}
.show-neutral:checked~.compare .candidate,.show-candidate:checked~.compare .neutral{display:none}
.warning{color:#9a281e} summary{cursor:pointer} a{color:#643143}
</style><h1>${escape(title)} · Art review</h1>
<p>Compare the saved artwork before packaging. Switch to Neutral and back to inspect the face at the same size and position.</p>
<details open><summary>What to check</summary><ul>
<li><strong>Acting.</strong> Compare the scene beat and the reference pair. Check expression strength, both brows, gaze and mouth together.</li>
<li><strong>Brow and mouth.</strong> Check for leftover neutral ink, a doubled brow, lines clipped under the fringe, or lips that slide sideways.</li>
<li><strong>Likeness.</strong> Watch both sides of the jaw and chin, nose, fringe, eye spacing, and each iris's hue and brightness.</li>
<li><strong>Skin.</strong> Inspect the nose and cheeks for light blocks, patch edges, banding, and uneven or misplaced flush.</li>
</ul></details>
<nav aria-label="Expressions"><ul>${rows.map(({ label }, index) => `<li><a href="#state-${index + 1}">${escape(label)}</a></li>`).join('')}</ul></nav>
${rows.map(({ label, neutral, finished, faceWindow, reference, sceneCue, changed, unchanged }, index) => {
    const comparison = (portrait, name) => `<div class="pair ${name.toLowerCase()}"><figure><a href="${portrait.url}"><img src="${portrait.url}" alt="${name} portrait" loading="lazy"></a><figcaption>${name} at portrait scale</figcaption></figure>${faceZoom(portrait, faceWindow, name)}</div>`
    const referencePair = reference ? `<details><summary>Acting reference pair</summary><div class="pair">${[reference.neutral, reference.expression].map((portrait, i) => `<figure>${faceZoom(portrait, reference.faceWindow, i ? 'Reference expression' : 'Reference neutral')}<figcaption>${i ? 'Reference expression' : 'Reference neutral'}</figcaption></figure>`).join('')}</div></details>` : ''
    return `<section id="state-${index + 1}"><h2>${escape(label)}</h2>${sceneCue ? `<p>${escape(sceneCue)}</p>` : ''}
${changed ? `<p class="warning">${changed} protected pixels differ from Neutral.</p>` : changed === 0 ? '<p>Protected pixels match Neutral.</p>' : ''}
${unchanged ? '<p class="warning">The candidate still matches Neutral.</p>' : ''}
${referencePair}<fieldset><legend>Show artwork</legend>
<input type="radio" id="neutral-${index}" name="frame-${index}" class="show-neutral"><label for="neutral-${index}">Neutral</label>
<input type="radio" id="candidate-${index}" name="frame-${index}" class="show-candidate" checked><label for="candidate-${index}">Candidate</label>
<div class="compare">${comparison(neutral, 'Neutral')}${comparison(finished, 'Candidate')}</div></fieldset></section>`
  }).join('')}</html>\n`
}

function reviewPage(title, rows) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title><style>
body{margin:2rem auto;max-width:70rem;padding:0 1rem;background:#f8f5f0;color:#222;font:16px system-ui}
section{border-top:1px solid #b9aaa0;padding:1rem 0 2rem} .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
figure{margin:0} figure img{display:block;width:100%;height:auto} figcaption{margin:.4rem 0}
.zoom{max-width:24rem;overflow:hidden;position:relative;aspect-ratio:1}
.zoom img{position:absolute;width:var(--w);height:auto;left:var(--x);top:var(--y);max-width:none}
a{color:#643143} code{overflow-wrap:anywhere}
</style><h1>${escape(title)}</h1><p>Review candidate. The portrait and face zoom use the same PNG.</p>
${rows.map(({ label, neutral, finished, faceWindow, delivery }) => {
    const style = portrait => `--w:${100 * portrait.image.width / faceWindow.width}%;--x:${-100 * faceWindow.x / faceWindow.width}%;--y:${-100 * faceWindow.y / faceWindow.height}%`
    const fig = (image, name) => `<figure><figcaption>${name}</figcaption><a href="${image.url}"><img src="${image.url}" alt="${name}"></a></figure>`
    const zoom = (image, name) => `<div class="zoom" style="${style(image)}"><img src="${image.url}" alt="${name} face zoom"></div>`
    return `<section><h2>${escape(label)}</h2><div class="pair">${fig(neutral, 'Neutral')}${fig(finished, 'Candidate')}
${zoom(neutral, 'Neutral')}${zoom(finished, 'Candidate')}</div>
<p>Delivery preview · ${delivery.kind === 'tile' ? 'Face tile' : 'Whole portrait'}. <code>${delivery.finishedSha256}</code></p></section>`
  }).join('')}</html>\n`
}

async function prepare(manifestPath, command, approved) {
  const file = normalSourceFile(content, manifestPath)
  const root = dirname(file)
  const manifest = json(file)
  if (manifest.schemaVersion !== 1 || manifest.kind !== 'portrait-first-study' || !Array.isArray(manifest.states) || !manifest.states.length) {
    throw Error('Expected a portrait-first study with at least one state')
  }
  const receiptFile = join(root, 'delivery', 'receipt.json')
  const existing = command === 'check' ? json(receiptFile) : null
  if (existing && (existing.kind !== 'portrait-delivery-receipt' || existing.schemaVersion !== 1 ||
    existing.states?.length !== manifest.states.length)) throw Error('Delivery receipt has a different state inventory')
  if (approved && (manifest.approval?.status !== 'approved' || manifest.approval.by !== 'owner')) {
    throw Error('The study needs explicit owner approval')
  }
  const protection = manifest.protectedPixels === undefined
    ? null
    : await pinned(root, manifest.protectedPixels, 'Protected pixels')
  if (protection && !protection.image.data.some((alpha, i) => i % 4 === 3 && alpha !== 0)) {
    throw Error('The protected-pixel image must mark at least one pixel in its alpha channel')
  }
  const seen = new Set()
  const rows = []
  for (const state of manifest.states) {
    const { character, outfit, expression, faceWindow } = state
    if (![character, outfit, expression].every(id) || expression === 'neutral') throw Error('Invalid expression key')
    const key = [character, outfit, expression].join('--')
    if (seen.has(key)) throw Error('Duplicate expression state ' + key)
    seen.add(key)
    const neutral = await pinned(root, state.neutral, key + ' neutral')
    const finished = await pinned(root, state.finished, key + ' finished')
    const changed = protection ? countProtectedPixelChanges(neutral.image, finished.image, protection.image) : null
    const unchanged = samePortrait(neutral.image, finished.image)
    const row = { label: state.label ?? `${outfit} · ${expression}`, faceWindow,
      neutral: { ...neutral, url: href(root, neutral.path) }, finished: { ...finished, url: href(root, finished.path) } }
    if (command === 'art-review') {
      if (neutral.image.width !== finished.image.width || neutral.image.height !== finished.image.height) {
        throw Error(key + ' finished portrait and Neutral must share the same canvas')
      }
      portraitWindow(neutral.image, faceWindow)
      const source = state.actingReference
      let reference
      if (source !== undefined) {
        const priorNeutral = await pinned(root, source?.neutral, key + ' reference neutral')
        const priorExpression = await pinned(root, source?.expression, key + ' reference expression')
        if (priorNeutral.image.width !== priorExpression.image.width || priorNeutral.image.height !== priorExpression.image.height) {
          throw Error(key + ' acting pair must share the same canvas')
        }
        portraitWindow(priorNeutral.image, source.faceWindow)
        reference = { faceWindow: source.faceWindow, neutral: { ...priorNeutral, url: href(root, priorNeutral.path) },
          expression: { ...priorExpression, url: href(root, priorExpression.path) } }
      }
      rows.push({ ...row, reference, sceneCue: state.sceneCue, changed, unchanged })
      continue
    }
    if (changed) throw Error(key + ' differs from Neutral at ' + changed + ' protected pixels')
    if (approved) {
      const pins = manifest.approval.states?.filter(row => row.key === key) ?? []
      if (pins.length !== 1 || pins[0].neutralSha256 !== state.neutral.sha256 || pins[0].finishedSha256 !== state.finished.sha256) {
        throw Error(key + ' is missing an owner approval for these exact neutral and finished PNGs')
      }
    }
    if (unchanged) throw Error(key + ' finished portrait still matches neutral')
    const planned = planPortraitDelivery(neutral.image, finished.image, faceWindow)
    const assetPath = 'delivery/' + key + '.png'
    const prior = existing?.states.find(row => row.key === key)
    const bytes = existing
      ? (await pinned(root, { path: assetPath, sha256: prior?.sha256 }, key + ' packaged asset')).bytes
      : planned.kind === 'tile'
        ? encodePortraitPNG(planned.image.width, planned.image.height, planned.image.data)
        : finished.bytes
    const decoded = await decodePortraitPNG(bytes)
    const reconstructed = planned.kind === 'tile'
      ? { ...neutral.image, data: composePortraitRGBA(neutral.image, decoded, planned.at, { sourceOver: true }) }
      : decoded
    if (decoded.width !== planned.image.width || decoded.height !== planned.image.height ||
      !samePortrait(reconstructed, finished.image)) throw Error(key + ' decoded delivery differs from the finished PNG')
    const delivery = {
      key, kind: planned.kind, path: assetPath, sha256: sha256(bytes), at: planned.at,
      neutralSha256: state.neutral.sha256, finishedSha256: state.finished.sha256,
      rgbaSha256: sha256(finished.image.data),
      ...(protection ? { protectedPixelsSha256: manifest.protectedPixels.sha256 } : {}),
    }
    if (existing && JSON.stringify(prior) !== JSON.stringify(delivery)) throw Error(key + ' receipt differs from verified delivery')
    rows.push({ ...row, bytes, delivery })
  }
  if (command === 'art-review') {
    writeNewOrSame(join(root, 'art-review.html'), artReviewPage(manifest.title ?? 'Expression review', rows))
    return { states: rows.length, protectedPixelFailures: rows.filter(row => row.changed > 0).length,
      identicalToNeutral: rows.filter(row => row.unchanged).length }
  }
  const receipt = { schemaVersion: 1, kind: 'portrait-delivery-receipt', states: rows.map(row => row.delivery) }
  if (command === 'review') {
    mkdirSync(contentDestination(content, dirname(receiptFile)), { recursive: true })
    for (const row of rows) writeNewOrSame(join(root, row.delivery.path), row.bytes)
    writeNewOrSame(receiptFile, JSON.stringify(receipt, null, 2) + '\n')
    writeNewOrSame(join(root, 'review.html'), reviewPage(manifest.title ?? 'Expression review', rows))
  }
  return { checked: rows.length, ownerApprovalChecked: approved, tile: receipt.states.filter(row => row.kind === 'tile').length,
    portrait: receipt.states.filter(row => row.kind === 'portrait').length,
    ...(protection ? { protectedPixelsChecked: rows.length } : {}) }
}

try {
  const [command, ...args] = process.argv.slice(2)
  const { values } = parseArgs({ args, options: { manifest: { type: 'string' }, approved: { type: 'boolean' } } })
  if (!['art-review', 'review', 'check'].includes(command) || !values.manifest || values.approved && command !== 'check') throw Error(usage)
  console.log(await prepare(resolve(values.manifest), command, Boolean(values.approved)))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
