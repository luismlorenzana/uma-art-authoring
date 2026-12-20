import { createPortraitRenderer, decodePortraitPNG } from './portrait-pixels.mjs'

const byId = (id) => document.getElementById(id)
const search = byId('search')
if (search) {
  const entries = [...document.querySelectorAll('[data-entry]')]
  const tiers = [...document.querySelectorAll('[data-tier]')]
  search.addEventListener('input', () => {
    const words = search.value.toLowerCase().trim().split(/\s+/)
    let shown = 0
    for (const entry of entries) {
      entry.hidden = !words.every((word) => entry.dataset.search.toLowerCase().includes(word))
      if (!entry.hidden) shown++
    }
    for (const tier of tiers) {
      tier.hidden = !tier.querySelector('[data-entry]:not([hidden])')
      if (!tier.hidden && search.value.trim() && tier instanceof HTMLDetailsElement) tier.open = true
    }
    byId('search-count').textContent = `${shown} ${shown === 1 ? 'result' : 'results'}`
    byId('no-results').hidden = shown > 0
  })
}

for (const image of document.querySelectorAll('img[data-cover-alternatives]')) {
  const alternatives = JSON.parse(image.dataset.coverAlternatives)
  const status = image.closest('[data-entry], .work')?.querySelector('[data-cover-status]')
  const imageLink = image.closest('.work-image')
  function tryNextCover() {
    const next = alternatives.shift()
    if (next) {
      if (imageLink) imageLink.href = next.url
      image.src = next.url
      if (status) status.textContent = next.status
    } else {
      const missing = document.createElement('span')
      missing.className = 'missing'
      missing.textContent = 'No image yet'
      if (status) status.textContent = missing.textContent
      imageLink?.removeAttribute('href')
      image.replaceWith(missing)
    }
  }
  image.addEventListener('error', tryNextCover)
  if (image.complete && !image.naturalWidth) tryNextCover()
}

const data = byId('portrait-data')
if (data) {
  const outfits = JSON.parse(data.textContent)
  const outfit = byId('outfit')
  const expression = byId('expression')
  const neutralLabel = byId('neutral-label')
  const neutralStatus = byId('neutral-status')
  const label = byId('expression-label')
  const error = byId('expression-error')
  const pixelReads = new Map()

  function loadPixels(url) {
    const cached = pixelReads.get(url)
    if (cached) return cached
    const request = fetch(url, { signal: AbortSignal.timeout(30000) }).then(async response => {
      if (!response.ok) throw new Error('Portrait image unavailable')
      return decodePortraitPNG(new Uint8Array(await response.arrayBuffer()))
    })
    if (pixelReads.size >= 16) pixelReads.delete(pixelReads.keys().next().value)
    pixelReads.set(url, request)
    void request.catch(() => {
      if (pixelReads.get(url) === request) pixelReads.delete(url)
    })
    return request
  }

  async function loadImage(url) {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  }

  function surface(container, onPresent) {
    return createPortraitRenderer({ loadImage, loadPixels, present(frame, name) {
      let node
      if (frame.kind === 'image') {
        node = frame.image
        node.alt = name + ' expression'
      } else {
        node = document.createElement('canvas')
        node.width = frame.width
        node.height = frame.height
        node.getContext('2d').putImageData(new ImageData(frame.data, frame.width, frame.height), 0, 0)
        node.setAttribute('role', 'img')
        node.setAttribute('aria-label', name + ' expression')
      }
      container.replaceChildren(node)
      onPresent(name)
    } })
  }

  const renderExpression = surface(byId('expression-frame'), name => { label.textContent = name; error.hidden = true })
  const renderNeutral = surface(byId('neutral'), name => { neutralLabel.textContent = name; neutralStatus.hidden = true })

  function selectExpression() {
    const selected = outfits[Number(outfit.value)]
    const state = selected.states[Number(expression.value)]
    error.textContent = 'Loading expression…'
    error.hidden = false
    const name = selected.label + ' · ' + state.label
    void renderExpression({ ...state, base: state.base ?? selected.base, sourceOver: state.sourceOver === true }, name).catch(() => {
      error.textContent = state.label + ' could not be loaded.'
      error.hidden = false
    })
  }

  function selectOutfit() {
    const selected = outfits[Number(outfit.value)]
    neutralStatus.textContent = 'Loading neutral portrait…'
    neutralStatus.hidden = false
    void renderNeutral({ image: selected.base }, selected.label + ' · Neutral').catch(() => {
      neutralStatus.textContent = 'The neutral portrait could not be loaded.'
      neutralStatus.hidden = false
    })
    expression.replaceChildren(...selected.states.map(({ label }, index) => new Option(label, String(index))))
    selectExpression()
  }

  outfit.addEventListener('change', selectOutfit)
  expression.addEventListener('change', selectExpression)
  selectOutfit()
}
