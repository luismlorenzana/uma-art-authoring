
const byId = (id) => document.getElementById(id)
const search = byId('search')
if (search) {
  const entries = [...document.querySelectorAll('[data-entry]')]
  const tiers = [...document.querySelectorAll('[data-tier]')]
  const runFilter = () => {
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
    const url = new URL(location.href)
    if (search.value.trim()) url.searchParams.set('q',search.value.trim())
    else url.searchParams.delete('q')
    history.replaceState(null,'',url)
  }
  search.addEventListener('input',runFilter)
  const initial = new URLSearchParams(location.search).get('q')
  if(initial){search.value=initial;runFilter()}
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
