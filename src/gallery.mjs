import { composePortraitRGBA, decodePortraitPNG } from './portrait-pixels.mjs'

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
  const neutral = byId('neutral')
  const neutralStatus = byId('neutral-status')
  const picture = byId('expression-image')
  const canvas = byId('expression-canvas')
  const error = byId('expression-error')
  let generation = 0
  let outfitGeneration = 0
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

  async function decodeImage(image, url) {
    if (image.getAttribute('src') !== url || (image.complete && !image.naturalWidth)) image.src = url
    await image.decode()
  }

  async function selectExpression() {
    const revision = ++generation
    const selected = outfits[Number(outfit.value)]
    const state = selected.states[Number(expression.value)]
    byId('expression-label').textContent = state.label
    error.textContent = 'Loading expression…'
    error.hidden = false
    picture.hidden = true
    canvas.hidden = true
    picture.alt = state.label + ' expression'
    if (state.image) {
      try {
        await decodeImage(picture, state.image)
        if (revision !== generation) return
        picture.hidden = false
        error.hidden = true
        return
      } catch {
        if (revision !== generation) return
      }
    }
    picture.removeAttribute('src')
    try {
      if (!state.face || !state.at) throw new Error('No expression layer is available')
      const [base, face] = await Promise.all([loadPixels(state.base ?? selected.base), loadPixels(state.face)])
      if (revision !== generation) return
      const pixels = composePortraitRGBA(base, face, state.at)
      canvas.width = base.width
      canvas.height = base.height
      canvas.getContext('2d').putImageData(new ImageData(pixels, base.width, base.height), 0, 0)
      canvas.setAttribute('aria-label', state.label + ' expression')
      canvas.hidden = false
      error.hidden = true
    } catch {
      if (revision !== generation) return
      error.textContent = 'This expression could not be loaded.'
    }
  }

  async function selectNeutral(base) {
    const revision = ++outfitGeneration
    neutral.hidden = true
    neutralStatus.textContent = 'Loading neutral portrait…'
    neutralStatus.hidden = false
    try {
      await decodeImage(neutral, base)
      if (revision !== outfitGeneration) return
      neutral.hidden = false
      neutralStatus.hidden = true
    } catch {
      if (revision === outfitGeneration) neutralStatus.textContent = 'The neutral portrait could not be loaded.'
    }
  }

  function selectOutfit() {
    const selected = outfits[Number(outfit.value)]
    void selectNeutral(selected.base)
    expression.replaceChildren(...selected.states.map(({ label }, index) => new Option(label, String(index))))
    void selectExpression()
  }

  outfit.addEventListener('change', selectOutfit)
  expression.addEventListener('change', () => void selectExpression())
  selectOutfit()
}
