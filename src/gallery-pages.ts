import {tierRoot,tierTitle,groupTitle,tierKeys,groupKeys,albumRoster,memberPath} from './album-navigation.js'
import { retiredRoute } from './retired-album-media.js'
import { albumChecklist } from './album-checklist.js'
import { localComponents } from './album-components.js'
import { localAlbums } from './album-registry.js'
import { ART_LABELS } from './art-address.js'
import { ART_UNIVERSES } from './art-taxonomy.js'
import { sharedEnemyArt, sharedEnemyIndex, sharedEnemySections, sharedEnemySlotId, type SharedEnemySection } from './shared-enemy-albums.js'
import { artSection, nativeSection, worldSlug } from './art-layout.js'
import { officialTiers, isOfficialTier } from './ranker-album-data.js'
import { canonAlbumBoards } from './canon-albums.js'
import { franchiseBoardIds, franchiseTierBoards } from './franchise-tiers.js'
import { farmSingleOutfitReference, verifyFarmSingleOutfitReference } from './farm-single-outfit.js'
import { farmPajamaMediaPath, farmPajamaReview } from './farm-pajama-style.js'
import { workFileURL } from './gallery-lib.js'
import { farmSeasonalVariantFor, installedFarmSeasonalLineup, isFarmSeason } from './farm-seasonal-lineup.js'
import { retiredFarmAlbumOutfit } from './farm-base-art.mjs'
import { baseArtGroups, cyberpunkCoreBaseArtNumbers } from './base-art-groups.mjs'
import { join } from 'node:path'
import { relative } from 'node:path'
import { artTypes, albumInputReferences, originalAuthoringReferences, questFarmSpringReference, questReferencePins, farmTranslationBaseline, farmSpringBaseReference, usesFarmSpringBase, franchiseReference, franchiseGalleryBoards, categoryEntry, entries, library, universes, type ArtType, type Entry, type Mounts, type FranchiseBoardEntry, type FranchiseGalleryBoard, type Universe, type Work } from './gallery-data.js'
import { artCategories, categoriesFor, isArtCategory, supportsCategory, type ArtCategory } from './art-categories.js'
import { galleryFarmSeasonalMasters, galleryOutfitCandidates, galleryOutfitTrials, type OutfitTrial } from './gallery-outfit-trials.js'
import { originalCharacterFolder, originalCollections, originalEntry, originalTabs, originalWorks, type OriginalTab } from './original-casts.js'
import { approvedFaceEmotes,faceEmoteExpressions } from './profile-crops.js'
const html = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
const urlFor = (universe: Universe, type?: ArtType, id?: string) =>
  '/character-art/' + [worldSlug(universe), type, id]
    .filter(Boolean).map(part => encodeURIComponent(part!)).join('/')
const franchiseBoardURL = (universe: Universe, board: FranchiseGalleryBoard, id?: string) => {
  const member = id && board.soulNames ? board.members.find(x=>(x.canonId ?? x.identity ?? x.id)===id) : undefined
  if(member)return memberPath(universe,board,member)
  return urlFor(universe) + '/' + board.id + (id ? '/' + encodeURIComponent(id) : '')
}
const cover = (url: string, name: string, alternatives?: Pick<Work, 'url' | 'status'>[]) => url
  ? `<img src="${html(url)}" alt="${html(name)}" loading="lazy" decoding="async"${alternatives ? ` data-cover-alternatives="${html(JSON.stringify(alternatives.map(({ url, status }) => ({ url, status }))))}"` : ''}>`
  : '<span class="missing">No image yet</span>'
const visibleMembers = (board: FranchiseGalleryBoard) => board.members.filter(({ tier }) => isOfficialTier(tier))
const visibleLegacyEntries = (universe: Universe, roster: Entry[]) => roster.filter(({ tier, tierLabel }) =>
  !/^DLC\s+\d+$/i.test(tierLabel ?? tier) &&
  (universe.slug !== 'high-fantasy' || !/^T\d+$/.test(tier) || isOfficialTier(tier)))
const chevron = '<span class="arrow" aria-hidden="true">↗</span>'
interface Crumb { label: string; href?: string }
function frame(title: string, crumbs: Crumb[], body: string, accent: string = '', script?: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${html(title)} · Art Gallery</title><link rel="stylesheet" href="/_gallery/style.css">${script ? `<script type="module" src="/_gallery/${script}"></script>` : ''}</head>
<body class="${accent}"><a class="skip" href="#main">Skip to content</a><header class="top"><div class="top-inner"><a class="wordmark" href="/character-art">Character Art</a><a href="/enemy-art">Enemy Art</a><nav aria-label="Breadcrumb"><ol>${crumbs.map(({ label, href }) =>
    `<li>${href ? `<a href="${href}">${html(label)}</a>` : `<span aria-current="page">${html(label)}</span>`}</li>`).join('')}</ol></nav></div></header><main id="main">${body}</main></body></html>`
}
function headline(title: string, count?: string) {
  return `<div class="heading"><h1>${html(title)}</h1>${count ? `<p>${html(count)}</p>` : ''}</div>`
}
const swimsuitReview = { key: 'swimsuit', label: 'Swimsuit' } as const
const farmWorkReview = { key: 'farm-work', label: 'Farm Work' } as const
const kimonoReview = { key: 'kimono', label: 'Kimono' } as const
const weddingReview = { key: 'wedding', label: 'Wedding' } as const
const compactOutfitReviews = [kimonoReview, weddingReview] as const
const singleOutfitReviews = [farmWorkReview, kimonoReview, swimsuitReview] as const
const summerReview = { key: 'summer', label: 'Summer' } as const
const seasonalOutfitReviews = [
  { key: 'spring', label: 'Spring' },
  summerReview,
  { key: 'fall', label: 'Fall' },
  { key: 'winter', label: 'Winter' },
] as const
const outfitReviews = [
  farmWorkReview,
  { key: 'garden-party', label: 'Garden Party' },
  kimonoReview,
  { key: 'dinner', label: 'Dinner' },
  swimsuitReview,
  weddingReview,
  ...seasonalOutfitReviews,
] as const
type OutfitReview = typeof outfitReviews[number]
type CompactOutfitReview = typeof compactOutfitReviews[number]
type SeasonalOutfitReview = typeof seasonalOutfitReviews[number]
type MainTier = typeof officialTiers[number]
type SingleOutfitReference = ReturnType<typeof farmSingleOutfitReference>
const outfitReviewURL = (u: Universe, outfit: OutfitReview, board?: string) =>
  `${urlFor(u)}/outfit-reviews/${outfit.key}${board ? `?board=${encodeURIComponent(board)}` : ''}`
const seasonalReviewURL = (u: Universe, outfit: SeasonalOutfitReview, tier: MainTier) =>
  `${urlFor(u)}/outfit-reviews/tier-${tier.slice(1)}/${outfit.key}`
const defaultLineupBoard = (outfit: CompactOutfitReview, first = 'uma') => outfit.key === 'wedding' ? 'all' : first
const outfitLineupURL = (u: Universe, outfit: CompactOutfitReview, tier: MainTier, board: string = defaultLineupBoard(outfit)) =>
  `${urlFor(u)}/outfit-reviews/tier-${tier.slice(1)}/${outfit.key}${board === defaultLineupBoard(outfit) ? '' : `?board=${encodeURIComponent(board)}`}`
const seasonalLineupLink = (review?: string) => review ? `<a href="/${html(review)}">Four-season lineup</a>` : ''
const seasonalAssignment = (spot?: number) => spot !== undefined && Number.isInteger(spot) && spot >= 1 && spot <= 10
  ? farmSeasonalVariantFor(spot) : undefined
function outfitReviewNav(u: Universe, current?: OutfitReview, board?: string, references?: { fourSeason?: string, pajamas?: string }) {
  const links = outfitReviews.filter(outfit => !retiredFarmAlbumOutfit(outfit.key))
  const seasonal = current ? seasonalOutfitReviews.find(outfit => outfit === current) : seasonalOutfitReviews[0]
  const compact = seasonal ? officialTiers.map(tier =>
    `<a href="${seasonalReviewURL(u, seasonal, tier)}">Compact Tier ${tier.slice(1)}</a>`).join('') : ''
  const lineupOutfit = compactOutfitReviews.find(outfit => outfit === current)
  const lineup = lineupOutfit ? officialTiers.map(tier =>
    `<a href="${outfitLineupURL(u, lineupOutfit, tier, board)}">Compact Tier ${tier.slice(1)}</a>`).join('') : ''
  const pajamas = references?.pajamas ? `<a href="${html(references.pajamas)}">Pajamas · VAR</a>` : ''
  return `<nav class="outfit-review-links" aria-label="Outfit reworks">${seasonalLineupLink(references?.fourSeason)}${pajamas}${links.map(outfit =>
    `<a href="${outfitReviewURL(u, outfit, board)}"${outfit === current ? ' aria-current="page"' : ''}>${outfit.label}</a>`).join('')}${compact}${lineup}</nav>`
}
function outfitTrialComparison(trial: OutfitTrial, outfit: OutfitReview, official?: SingleOutfitReference, historical = false) {
  let status = historical ? (trial.variantApproved ? 'Earlier approved study' : 'Earlier trial')
    : trial.variantApproved ? 'Variant approved' : 'Trial · awaiting review'
  if (official && trial.variantApproved) {
    if (trial.sha256 === official.pattern.sha256 && trial.actor.identity === official.source.actorId) status = `Official ${official.variantId} reference`
    else if (trial.variantId !== official.variantId) status = 'Earlier approved study'
  }
  const comparison = trial.currentIsSpring ? 'Spring base' : outfit.key === 'garden-party' ? 'Outfit at time of review' : 'Current outfit'
  const reference = trial.patternIsFit ? 'Fit reference' : 'Pattern from'
  const figure = ({ label, url }: { label: string; url: string }) => `<figure class="work"><a class="work-image" href="${html(url)}" target="_blank" rel="noopener">${cover(url, trial.actor.name + ' · ' + label)}</a><figcaption><strong>${html(label)}</strong></figcaption></figure>`
  const figures = [
    { label: comparison, url: trial.current }, { label: status, url: trial.candidate },
  ].map(figure).join('')
  const alternates = trial.alternates.length ? `<section class="outfit-trial-season">
    <h4>Alternate trials</h4><div class="outfit-trial-grid outfit-trial-alternates">${trial.alternates.map(figure).join('')}</div></section>` : ''
  return `<p class="outfit-trial-summary">${trial.variantId ? `<strong>${html(trial.variantId)}</strong> · ` : ''}${trial.label ? `${html(trial.label)} · ` : ''}${reference} <a href="${html(trial.patternImage)}" target="_blank" rel="noopener">${html(trial.pattern.name)}</a></p>
    <div class="outfit-trial-grid">${figures}</div>
    ${alternates}
    <details><summary>Trial record</summary><p>${html(trial.version)} · SHA-256 <code>${html(trial.sha256)}</code></p></details>`
}
function outfitTrialCard(trial: OutfitTrial, album: string, id: string, outfit: OutfitReview,
  official?: SingleOutfitReference, summer?: OutfitTrial, assigned?: string) {
  const comparison = outfitTrialComparison(trial, outfit, official, Boolean(assigned))
  const views = summer ? [
    { label: outfit.label, comparison },
    { label: summerReview.label, comparison: outfitTrialComparison(summer, summerReview, undefined, Boolean(assigned)) },
  ].map(view => `<section class="outfit-trial-season"><h4>${view.label}</h4>${view.comparison}</section>`).join('') : comparison
  const hasAlternates = trial.alternates.length || summer?.alternates.length
  return `<article class="outfit-trial${hasAlternates ? ' outfit-trial--wide' : ''}" id="actor-${id}" data-outfit-trial>
    <h3><a href="${album}">${html(trial.actor.name)}</a></h3>
    ${assigned ? `<p>Current authoring assignment · ${html(assigned)}</p>` : ''}
    ${views}
  </article>`
}
function reviewBoardIds(boards: FranchiseGalleryBoard[]) {
  const groups = boards.map(board => board.id).filter(id => /^group-[1-5]$/.test(id)).sort()
  // A partially migrated index still needs its installed board IDs in roster order.
  return groups.length && groups.length === boards.length ? groups : [...franchiseBoardIds]
}
async function outfitReviewPage(mounts: Mounts, u: Universe, outfit: OutfitReview, search: URLSearchParams) {
  const boards = franchiseGalleryBoards(mounts, u)
  const ids = reviewBoardIds(boards)
  const active = ids.find(id => id === search.get('board')) ?? ids[0]
  const board = boards.find(item => item.id === active)
  const seasonal = isFarmSeason(outfit.key) ? installedFarmSeasonalLineup(mounts.work) : undefined
  const tabs = `<nav class="tabs" aria-label="Board selection">${ids.map(id =>
    `<a href="${outfitReviewURL(u, outfit, id)}"${id === active ? ' aria-current="page"' : ''}>${html(boards.find(board => board.id === id)?.label ?? id.toUpperCase())}</a>`).join('')}</nav>`
  const sharedDesign = singleOutfitReviews.find(review => review.key === outfit.key)
  const [trials, summerTrials, official, masters] = await Promise.all([
    board && galleryOutfitTrials(mounts, outfit.key, boards, board),
    board && outfit.key === 'spring' ? galleryOutfitTrials(mounts, summerReview.key, boards, board) : undefined,
    sharedDesign ? verifyFarmSingleOutfitReference(mounts.work, sharedDesign.key).catch(() => undefined) : undefined,
    board && seasonal ? galleryFarmSeasonalMasters(mounts, outfit.key, board, board.members) : undefined,
  ])
  const libraries = new Map<ArtType, ReturnType<typeof library>>()
  const tiers = board ? await Promise.all(officialTiers.map(async tier => {
    const members = board.members.filter(member => member.tier === tier).sort((a, b) => (a.spot ?? 0) - (b.spot ?? 0))
    const cards = await Promise.all(members.map(async entry => {
      const identity = entry.identity ?? entry.id
      const id = encodeURIComponent(identity), album = franchiseBoardURL(u, board, identity)
      const assignment = seasonal && seasonalAssignment(entry.spot)
      const master = masters?.get(identity)
      if (master && seasonal) {
        const status = master.approved ? 'Pinned design reference' : 'Design reference candidate'
        const comparison = seasonal.review ? `<a href="/${html(seasonal.review)}#${master.variantId?.toLowerCase()}">Compare seasons</a>` : ''
        const card = `<figure class="work" id="actor-${id}"><a class="work-image" href="${html(master.url)}" target="_blank" rel="noopener">${cover(master.url, entry.name)}</a>
          <figcaption><strong><a href="${album}">${html(entry.name)}</a></strong><span>${html(master.variantId ?? '')} · ${status}</span>
          ${comparison}</figcaption></figure>`
        return { card, available: true }
      }
      const trial = trials?.get(identity)
      if (trial) {
        const summer = summerTrials?.get(identity)
        return { card: outfitTrialCard(trial, album, id, outfit, official, summer, assignment), available: true, trial: true }
      }
      const type = entry.album === 'franchise' ? 'characters' : entry.album
      const lib = libraries.get(type) ?? library(mounts, u, type)
      libraries.set(type, lib)
      const look = await lib.wardrobeLook(entry, outfit.key)
      const variantId = outfit.key === 'garden-party' ? look?.wardrobeSelection?.variantId : assignment
      const picture = look
        ? `<a class="work-image" href="${html(look.url)}" target="_blank" rel="noopener">${cover(look.url, `${entry.name} · ${outfit.label}`)}</a>`
        : '<div class="work-image"><span class="missing">Outfit unavailable</span></div>'
      const card = `<figure class="work" id="actor-${id}">${picture}<figcaption><strong><a href="${album}">${html(entry.name)}</a></strong>${entry.spot ? `<span>Spot ${entry.spot}</span>` : ''}${variantId ? `<span>${html(variantId)}</span>` : ''}</figcaption></figure>`
      return { card, available: Boolean(look) }
    }))
    return { label: members[0]?.tierLabel ?? `Tier ${tier.slice(1)}`, cards }
  })) : []
  const title = `${outfit.label} outfit rework`
  const detail = retiredFarmAlbumOutfit(outfit.key) ? 'Retired outfit · Saved reference studies' : 'Current outfits for body-proportion review · Tiers 1–4'
  const cards = tiers.flatMap(tier => tier.cards)
  const available = cards.filter(card => card.available).length
  const sections = tiers.filter(tier => tier.cards.length).map(({ label, cards }) => {
    const trialCount = cards.filter(card => card.trial).length
    return `<section class="tier"><h2>${html(label)}${trialCount ? ` · ${trialCount} ${trialCount === 1 ? 'trial' : 'trials'}` : ''}</h2><div class="work-grid outfit-review-grid${trialCount ? ' outfit-review-grid--paired' : ''}">${cards.map(({ card }) => card).join('')}</div></section>`
  }).join('')
  const lineup = cards.length ? `<p class="outfit-review-count">${cards.length} ${cards.length === 1 ? 'character' : 'characters'} · ${available} ${available === 1 ? 'outfit' : 'outfits'} available</p>${sections}`
    : '<p class="empty">No Tier 1–4 placements found for this board.</p>'
  const referenceUrl = official ? '/_gallery/media/work/' + official.pattern.path.split('/').map(encodeURIComponent).join('/') : ''
  const referenceName = outfit.key === 'swimsuit' ? 'swimsuit' : outfit.label
  const reference = official ? `<aside class="outfit-reference" id="${outfit.key}-reference">
    <a href="${html(referenceUrl)}" target="_blank" rel="noopener">${cover(referenceUrl, `Approved ${official.variantId} ${referenceName} reference`)}</a>
    <div><h2>Official ${referenceName} reference · ${html(official.variantId)}</h2><p>${html(official.label)} · All Farm boards</p>
    <a href="${html(referenceUrl)}" target="_blank" rel="noopener">Open full-size design</a></div>
  </aside>` : ''
  return frame(title, [{ label: u.title, href: urlFor(u) }, { label: title }],
    headline(title, detail) + outfitReviewNav(u, outfit, active, {
      fourSeason: seasonal?.review, pajamas: farmPajamaReview(mounts.work),
    }) + tabs + reference + lineup, u.accent)
}
async function outfitLineupPage(mounts: Mounts, u: Universe, outfit: CompactOutfitReview, tier: MainTier, search: URLSearchParams) {
  const boards = franchiseGalleryBoards(mounts, u)
  const ids = reviewBoardIds(boards)
  const active = ids.find(id => id === search.get('board')) ?? defaultLineupBoard(outfit, ids[0])
  const boardLabel = (id: string) => boards.find(group => group.id === id)?.label ?? id.toUpperCase()
  const tierLabel = `Tier ${tier.slice(1)}`
  const all = active === 'all'
  const title = `${outfit.label} · ${tierLabel}${all ? '' : ` ${boardLabel(active)}`}`
  const tabIds = outfit.key === 'wedding' ? ['all', ...ids] : ids
  const sections = await Promise.all((all ? ids : [active]).map(async boardId => {
    const board = boards.find(group => group.id === boardId)
    if (!board) return ''
    const members = board.members.filter(entry => entry.tier === tier).sort((a, b) => (a.spot ?? 0) - (b.spot ?? 0))
    const candidates = await galleryOutfitCandidates(mounts, outfit.key, board, members)
    const fullReview = outfitReviewURL(u, outfit, boardId)
    const cards = members.flatMap(entry => {
      const identity = entry.identity ?? entry.id
      const candidate = candidates.get(identity)
      if (!candidate) return []
      const actorId = `actor-${encodeURIComponent(identity)}`
      const id = all ? `${boardId}-${actorId}` : actorId
      const variant = candidate.variantId
      const alt = `${entry.name} · ${outfit.label}${variant ? ` ${variant}` : ''}`
      return [`<figure class="work seasonal-card" id="${id}">
        <a class="work-image" href="${html(candidate.url)}" target="_blank" rel="noopener">${cover(candidate.url, alt)}</a>
        <figcaption><strong><a href="${fullReview}#${actorId}">${html(entry.name)}</a></strong>${outfit.key === 'wedding' && variant ? `<span>${html(variant)}</span>` : ''}</figcaption>
      </figure>`]
    })
    if (!cards.length) return ''
    const grid = `<div class="seasonal-grid">${cards.join('')}</div>`
    return all ? `<section class="tier seasonal-board" id="board-${boardId}"><h2>${html(board.label)}</h2>${grid}</section>` : grid
  }))
  const tabs = `<nav class="tabs" aria-label="Franchise boards">${tabIds.map(id =>
    `<a href="${outfitLineupURL(u, outfit, tier, id)}"${id === active ? ' aria-current="page"' : ''}>${id === 'all' ? 'All groups' : html(boardLabel(id))}</a>`).join('')}</nav>`
  const tiers = `<nav class="tabs" aria-label="${outfit.label} tiers">${officialTiers.map(value =>
    `<a href="${outfitLineupURL(u, outfit, value, active)}"${value === tier ? ' aria-current="page"' : ''}>Tier ${value.slice(1)}</a>`).join('')}</nav>`
  const lineup = sections.join('') || `<p class="empty">No ${tierLabel} ${outfit.label} trials are available.</p>`
  return frame(title, [{ label: u.title, href: urlFor(u) }, { label: `${outfit.label} comparisons`, href: outfitReviewURL(u, outfit, all ? undefined : active) }, { label: title }],
    headline(title) + tiers + tabs + lineup, `${u.accent} seasonal-review`)
}
async function seasonalReviewPage(mounts: Mounts, u: Universe, outfit: SeasonalOutfitReview, tier: MainTier) {
  const boards = franchiseGalleryBoards(mounts, u)
  const seasonal = installedFarmSeasonalLineup(mounts.work)
  const libraries = new Map<ArtType, ReturnType<typeof library>>()
  const sections = await Promise.all(reviewBoardIds(boards).map(async id => {
    const board = boards.find(item => item.id === id)
    const members = board?.members.filter(entry => entry.tier === tier).sort((a, b) => (a.spot ?? 0) - (b.spot ?? 0))
    if (!board || !members?.length) return
    const candidates = await galleryOutfitCandidates(mounts, outfit.key, board, members)
    const cards = await Promise.all(members.map(async entry => {
      const identity = entry.identity ?? entry.id
      const anchor = `actor-${id}-${encodeURIComponent(identity)}`
      const candidate = candidates.get(identity)
      let url = candidate?.url
      const assigned = seasonal && seasonalAssignment(entry.spot)
      let status = candidate?.master ? (candidate.approved ? 'Pinned reference' : 'Reference candidate')
        : candidate?.approved ? (assigned ? 'Earlier approval' : 'Approved') : (assigned ? 'Earlier review' : 'Latest review')
      if (!candidate) {
        const type = entry.album === 'franchise' ? 'characters' : entry.album
        const lib = libraries.get(type) ?? library(mounts, u, type)
        libraries.set(type, lib)
        const look = await lib.wardrobeLook(entry, outfit.key)
        if (look?.status === 'Approved' || look?.status === 'Published') {
          url = look.url
          status = 'Approved'
        }
      }
      const name = html(entry.name)
      const picture = url
        ? `<a class="work-image" href="${html(url)}" target="_blank" rel="noopener">${cover(url, `${entry.name} · ${outfit.label}`)}</a>`
        : '<div class="work-image"><span class="missing">Outfit unavailable</span></div>'
      const badge = url ? `<span class="seasonal-status" data-status="${candidate?.approved || status === 'Approved' ? 'approved' : 'review'}">${status}</span>` : ''
      const otherSeasons = seasonalOutfitReviews.filter(season => season !== outfit).map(season =>
        `<a href="${seasonalReviewURL(u, season, tier)}#${anchor}" aria-label="${name} · ${season.label}">${season.label}</a>`).join('')
      return `<figure class="work seasonal-card" id="${anchor}">${picture}
        <figcaption><strong><a href="${franchiseBoardURL(u, board, identity)}">${name}</a></strong>${assigned ? `<span>${html(assigned)}</span>` : ''}${badge}
        <nav class="seasonal-character-links" aria-label="Other seasons for ${name}">${otherSeasons}</nav></figcaption></figure>`
    }))
    return { id, label: board.label, cards }
  }))
  const lineup = sections.filter(section => section !== undefined)
  const tierLabel = `Tier ${tier.slice(1)}`
  const title = `${outfit.label} · ${tierLabel}`
  const seasons = `<nav class="tabs seasonal-tabs" aria-label="Seasons">${seasonalOutfitReviews.map(season =>
    `<a href="${seasonalReviewURL(u, season, tier)}"${season === outfit ? ' aria-current="page"' : ''}>${season.label}</a>`).join('')}</nav>`
  const jumps = lineup.map(({ id, label }) => `<a href="#board-${id}">${html(label)}</a>`).join('')
  const navigation = `<nav class="seasonal-jumps" aria-label="Franchise groups">${jumps}${seasonalLineupLink(seasonal?.review)}<a class="seasonal-full-review" href="${outfitReviewURL(u, outfit)}">Full comparisons</a></nav>`
  const gallery = lineup.map(({ id, label, cards }) => `<section class="tier seasonal-board" id="board-${id}">
    <h2>${html(label)}</h2><div class="seasonal-grid">${cards.join('')}</div></section>`).join('')
  return frame(title, [{ label: u.title, href: urlFor(u) }, { label: title }],
    headline(title) + seasons + navigation + (gallery || `<p class="empty">No ${tierLabel} placements found.</p>`), `${u.accent} seasonal-review`)
}
function tile({ label, detail, to, image, accent }: { label: string; detail: string; to: string; image: string; accent: string }) {
  return `<a class="tile ${accent}" href="${to}"><div class="tile-image">${cover(image, '')}</div><div class="tile-text"><div><h2>${html(label)}</h2><p>${html(detail)}</p></div>${chevron}</div></a>`
}
function artGrid(files: Work[], deferMedia = false, album = '') {
  return `<div class="work-grid">${files.map((file) => {
    const url = html(file.url), label = html(file.label)
    const framed = file.frame
    const picture = framed
      ? `<svg role="img" aria-label="${label}" width="${framed.width}" height="${framed.height}" viewBox="0 0 ${framed.width} ${framed.height}"><image href="${url}" width="${framed.width}" height="${framed.height}" transform="translate(${framed.x} ${framed.y}) scale(${framed.scale})"/></svg>`
      : cover(file.url, file.label, deferMedia ? file.alternatives ?? [] : undefined)
    const anchor = file.albumId ? ' id="'+html(file.albumId)+'"' : ''
    const related = album && file.albumId && file.albumSection === 'date' ? (file.albumId.endsWith('_base')
      ? '<a href="'+html(album)+'/splash-art#'+html(file.albumId.replace(/_base$/, '_splash'))+'">View splash</a>'
      : '<a href="'+html(album)+'/base-art#'+html(file.albumId.replace(/_splash$/, '_base'))+'">View base</a>') : ''
    return `<figure class="work"${anchor}><a class="work-image${framed ? ' work-image--framed' : ''}" href="${url}" target="_blank" rel="noopener">${picture}</a><figcaption><strong>${label}</strong><span data-cover-status>${html(file.status)}</span>${related}</figcaption></figure>`
  }).join('')}</div>`
}
function albumProfile(mounts: Mounts, universe: Universe, entry: Entry, lib: ReturnType<typeof library>) {
  if (universe.slug === 'high-fantasy') return lib.baseProfile(entry)
  return lib.baseProfile(entry) || originalAuthoringReferences(mounts, universe, entry).find(ref => ref.kind === 'face')?.url || ''
}
const titleFor=(u:Universe)=>u.title.replace(/^Uma\s+/i,'')
const albumGames=['farm-life','cyberpunk','high-fantasy'].map(key=>universes.find(u=>u.slug===key)!)
const rosterSearch=(count:number)=>
  '<div class="list-tools"><label for="search">Search by name, group, look or art ID</label><input id="search" type="search" autocomplete="off"><span id="search-count" role="status">'+count+' characters</span></div>'
const noAlbums='<p class="empty" id="no-results" hidden>No matching albums.</p>'
function tierRoster(mounts:Mounts,u:Universe,boards:FranchiseGalleryBoard[],tier:string,group?:string){
  if(group&&!groupKeys.some(id=>id===group))return null
  const world=worldSlug(u),game=titleFor(u),root=urlFor(u),here=tierRoot(u,tier)
  const catalog=localAlbums(mounts.art)
  const all=albumRoster(boards).filter(x=>x.tier===tier&&(!group||x.board.id===group))
  const nav=(label:string,options:{href:string,text:string,selected:boolean}[])=>'<nav class="tabs" aria-label="'+label+'">'+options.map(item=>
    '<a href="'+item.href+'"'+(item.selected?' aria-current="page"':'')+'>'+item.text+'</a>').join('')+'</nav>'
  const links=nav('Tier',tierKeys.map(key=>({href:tierRoot(u,key)+(group?'/'+group:''),text:tierTitle(key),selected:tier===key})))+
    nav('Group',[{href:here,text:'All groups',selected:!group},...groupKeys.map(key=>({href:here+'/'+key,text:groupTitle(key),selected:group===key}))])
  const faces=localComponents(mounts.art)
  const libraryForRoster=library(mounts,u,'characters')
  const blocks=groupKeys.map(id=>{
    const members=all.filter(row=>row.board.id===id)
    if(!members.length)return ''
    const cards=members.map(({board,entry})=>{
      const actor=entry.canonId??entry.identity??entry.id
      const spring=catalog?.select({game:world,subject:actor,section:'seasonal',slot:'spring',form:'base'})
      const image=spring?'/_gallery/album/'+spring.objectKey+'?profile=1':libraryForRoster.baseProfile(entry)
      const tags=[game,entry.name,actor,tierTitle(tier),groupTitle(id),catalog && albumChecklist(catalog,faces,world,actor)?.search].join(' ')
      return '<a class="entry" data-entry data-search="'+html(tags)+'" href="'+memberPath(u,board,entry)+'"><div class="entry-image">'+cover(image,'')+'</div><div class="entry-text"><strong>'+html(entry.name)+'</strong><span>'+groupTitle(id)+(entry.spot?' · Spot '+entry.spot:'')+'</span></div></a>'
    }).join('')
    return '<section data-tier class="tier"><h2><a href="'+here+'/'+id+'">'+groupTitle(id)+'</a></h2><div class="cast-grid">'+cards+'</div></section>'
  }).join('')
  const heading=tierTitle(tier)+(group?' · '+groupTitle(group):'')
  const crumbs=[{label:game,href:root},{label:tierTitle(tier),href:here},...(group?[{label:groupTitle(group)}]:[])]
  return frame(game+' · '+heading,crumbs,headline(heading,all.length+' characters')+links+rosterSearch(all.length)+blocks+noAlbums,u.accent,'gallery.mjs')
}
function tierHome(mounts:Mounts,u:Universe,boards:FranchiseGalleryBoard[]){
  const game=titleFor(u),subjectRows=albumRoster(boards),root=urlFor(u)
  const app=localAlbums(mounts.art)
  const tiles=tierKeys.map(tier=>{
    const entries=subjectRows.filter(item=>item.tier===tier)
    const lead=entries[0]?.entry
    const actor=lead?.canonId??lead?.identity??lead?.id
    const image=actor && app?.select({game:worldSlug(u),subject:actor,section:'seasonal',slot:'spring',form:'base'})
    return tile({label:tierTitle(tier),detail:entries.length+' characters · '+new Set(entries.map(x=>x.board.id)).size+' groups',to:tierRoot(u,tier),accent:u.accent,
      image:image?'/_gallery/album/'+image.objectKey+'?profile=1':''})
  })
  const links=app?'<p><a class="checklist-link" href="'+root+'/checklist">Album checklist</a></p>':''
  return frame(game,[{label:game}],headline(game,subjectRows.length+' characters')+'<div class="tiles">'+tiles.join('')+'</div>'+links,u.accent)
}
export function homePage(mounts: Mounts) {
  const tiles = albumGames.map((u) => {
    const boards = canonAlbumBoards(mounts,u)
    if (boards) {
      const roster=albumRoster(boards)
      const first=roster[0]?.entry
      const subject=first?.canonId??first?.identity??first?.id
      const spring=subject && localAlbums(mounts.art)?.select({game:worldSlug(u),subject,section:'seasonal',slot:'spring',form:'base'})
      return tile({label:titleFor(u),detail:roster.length+' characters · 4 tiers',to:urlFor(u),accent:u.accent,
        image:spring?'/_gallery/album/'+spring.objectKey+'?profile=1':''})
    }
    const roster = visibleLegacyEntries(u, entries(mounts, u, 'characters'))
    const lib = library(mounts, u, 'characters')
    const first = roster.find(entry => entry.tier !== 'Unranked')
    const legacyBoards = franchiseGalleryBoards(mounts, u)
    const count = legacyBoards.length ? legacyBoards.reduce((sum, board) => sum + visibleMembers(board).length, 0)
      : roster.filter(entry => entry.tier !== 'Unranked').length
    return tile({ label: titleFor(u), detail: `${count} characters`, to: urlFor(u), accent: u.accent,
      image: first ? albumProfile(mounts, u, first, lib) || (usesFarmSpringBase(mounts, u) ? farmSpringBaseReference(mounts, first)?.url ?? ''
        : lib.cover(first)?.url ?? (lib.approvedWardrobeOnly && !first.rankerReference ? '' : lib.baseline(first))) : '' })
  })
  return frame('Character Art', [], headline('Character Art', 'Choose a game') + `<div class="tiles">${tiles.join('')}</div>`)
}
function checklistPage(mounts: Mounts, u: Universe) {
  const catalog = localAlbums(mounts.art)
  const boards = canonAlbumBoards(mounts,u)
  if (!catalog || !boards) return null
  const extras = localComponents(mounts.art)
  const members = albumRoster(boards).map(({board,entry}) => {
    const id = entry.canonId ?? entry.identity ?? entry.id
    const row = albumChecklist(catalog,extras,worldSlug(u),id)
    const href = memberPath(u,board,entry)
    const link = (section:string,count:number|undefined) =>
      '<td><a href="'+href+section+'">'+(count ?? '—')+'</a></td>'
    const keys = html([titleFor(u),entry.name,tierTitle(entry.tier),groupTitle(board.id),row?.search].join(' '))
    const dateCells = row?.dates.map(pair => '<td><a href="'+href+(pair.splash?'/splash-art#'+html(pair.splash):'/base-art')+'">'+(pair.paired?'2/2':Number(!!pair.base)+Number(!!pair.splash)+'/2')+'</a></td>').join('') ?? '<td colspan="5">Unregistered</td>'
    return '<tr data-entry data-search="'+keys+'"><th scope="row"><a href="'+href+'">'+html(entry.name)+'</a><br><small><a href="'+tierRoot(u,entry.tier)+'">'+tierTitle(entry.tier)+'</a> · <a href="'+tierRoot(u,entry.tier)+'/'+board.id+'">'+groupTitle(board.id)+'</a></small></th>'+
      link('/base-art',row?.bases)+link('/splash-art',row?.splashes)+dateCells + link('/expressions',row?.faces)+'</tr>'
  })
  const slots = Object.values(ART_LABELS.date).map(label=>'<th>'+html(label)+'</th>').join('')
  const body = headline('Album checklist', members.length+' albums') +
    '<div class="list-tools"><label for="search">Find an album or art ID</label><input type="search" id="search" autocomplete="off"><span id="search-count" role="status">'+members.length+' albums</span></div>'+
    '<p>Each date pairs a base with its splash. Each character has one set of 11 Spring expressions.</p>'+
    '<div class="album-checklist"><table><thead><tr><th>Album</th><th>Bases</th><th>Splashes</th>'+slots+'<th>Spring expressions</th></tr></thead><tbody>'+members.join('')+'</tbody></table></div>'+
    '<p id="no-results" class="empty" hidden>No matching albums.</p>'
  return frame('Album checklist',[{label:titleFor(u),href:urlFor(u)},{label:'Checklist'}],body,u.accent,'gallery.mjs')
}
function universePage(mounts: Mounts, u: Universe) {
  const canon = canonAlbumBoards(mounts, u)
  if(canon) return tierHome(mounts,u,canon)
  const boards = franchiseGalleryBoards(mounts,u)
  const tiles = boards.length ? boards.map(board => {
    const members = visibleMembers(board)
    const first = members[0]
    const image = first ? (canon ? library(mounts, u, 'characters').baseProfile(first) : albumProfile(mounts, u, first, library(mounts, u, 'characters'))) || (usesFarmSpringBase(mounts, u)
      ? farmSpringBaseReference(mounts, first)?.url ?? ''
      : canon ? '' : originalAuthoringReferences(mounts, u, first).find(ref => ref.kind === 'face')?.url ?? '') : ''
    return tile({ label: board.label, detail: members.length + ' ranked', to: franchiseBoardURL(u, board), accent: u.accent, image })
  }) : [tile({ label: artTypes.characters.label, detail: `${visibleLegacyEntries(u, entries(mounts, u, 'characters')).filter(entry => entry.tier !== 'Unranked').length} in the cast`,
    to: urlFor(u, 'characters'), accent: u.accent, image: '' })]
  for (const { collection } of originalCollections(mounts.work, u.slug)) {
    tiles.push(tile({ label: collection.title, detail: [collection.subtitle, `${collection.characters.length} original characters`].filter(Boolean).join(' · '), to: urlFor(u) + '/originals/' + collection.id, accent: u.accent, image: '' }))
  }
  let archive = ''
  if (!canon && boards.length && (u.slug === 'high-fantasy' || boards[0]?.canonical)) {
    const ranked = new Set(franchiseGalleryBoards(mounts, u, true).flatMap(board => board.members.map(member => member.identity)))
    const earlier = visibleLegacyEntries(u, entries(mounts, u, 'characters')).filter(entry => !ranked.has(entry.identity))
      .map(entry => ({ name: entry.name, href: urlFor(u, 'characters', entry.identity ?? entry.id) }))
      .sort((a, b) => a.name.localeCompare(b.name))
    if (earlier.length) archive = `<details class="tier unranked"><summary>Earlier albums (${earlier.length})</summary><ul>${
      earlier.map(entry => `<li><a href="${entry.href}">${html(entry.name)}</a></li>`).join('')
    }</ul></details>`
  }
  const reviews = u.slug === 'farm-life' ? `<section class="outfit-review-home"><h2>Outfit reworks</h2>${outfitReviewNav(u, undefined, undefined, {
    fourSeason: installedFarmSeasonalLineup(mounts.work)?.review, pajamas: farmPajamaReview(mounts.work),
  })}</section>` : ''
  const checklist = ''
  return frame(u.title, [{ label: u.title }], headline(u.title) + checklist + reviews + `<div class="tiles">${tiles.join('')}</div>` + archive, u.accent)
}
function listPage(mounts: Mounts, u: Universe, type: ArtType, roster: Entry[]) {
  const lib = library(mounts, u, type)
  const ranked = roster.filter(item => item.tier !== 'Unranked'), unranked = roster.filter(item => item.tier === 'Unranked')
  const tiers = new Map(ranked.map(entry => [entry.tier, entry.tierLabel || entry.tier]))
  const cards = (people: Entry[]) => people.map(item => {
    const first = lib.cover(item)
    const image = albumProfile(mounts, u, item, lib) || (first?.url ?? (lib.approvedWardrobeOnly && !item.rankerReference ? '' : lib.baseline(item)))
    return `<a class="entry" href="${urlFor(u, type, item.id)}" data-entry data-search="${html([item.name, item.tier].join(' '))}"><div class="entry-image">${cover(image, '')}</div><div class="entry-text"><strong>${html(item.name)}</strong><span data-cover-status>${first?.status ?? (image ? 'Baseline' : 'No image yet')}</span></div></a>`
  }).join('')
  const sections = [...tiers].map(([tier, label]) => `<section class="tier" data-tier><h2>${html(label || 'Cast')}</h2><div class="cast-grid">${cards(ranked.filter(item => item.tier === tier))}</div></section>`).join('')
  const archive = unranked.length ? `<details class="tier unranked" data-tier><summary>Unranked (${unranked.length})</summary><div class="cast-grid">${cards(unranked)}</div></details>` : ''
  const { label, singular } = artTypes[type]
  const search = roster.length ? `<div class="list-tools"><label for="search">Find a ${singular.toLowerCase()}</label><input id="search" type="search" autocomplete="off"><span id="search-count" role="status">${ranked.length} ranked</span></div>` : ''
  const heading = label
  return frame(heading, [{ label: u.title, href: urlFor(u) }, { label }], headline(heading, `${ranked.length} in the cast`) +
    search + (sections || archive ? sections + archive : '<p class="empty">No cast entries yet.</p>') + '<p class="empty" id="no-results" hidden>No matching entries.</p>',
    u.accent, 'gallery.mjs')
}
function franchiseBoardPage(mounts: Mounts, u: Universe, board: FranchiseGalleryBoard, dlc = false) {
  const members = dlc ? board.members.filter(member => !isOfficialTier(member.tier)) : visibleMembers(board)
  const tiers = new Map(members.map(entry => [entry.tier, entry.tierLabel ?? entry.tier]))
  const lib = library(mounts, u, 'characters')
  const springRoster = usesFarmSpringBase(mounts, u)
  const artFor = (entry: Entry | FranchiseBoardEntry) => {
    const authored = board.soulNames ? lib.baseProfile(entry) : albumProfile(mounts, u, entry, lib)
    if (authored) return authored
    const spring = springRoster ? farmSpringBaseReference(mounts, entry, false) : undefined
    if (spring) return spring.url
    if (board.soulNames) return lib.cover(entry)?.url ?? ''
    const pinned = entry.franchiseReference
    const profile = pinned && franchiseReference(mounts, pinned.face, pinned.release)
    if (profile) return profile
    return lib.cover(entry)?.url ?? originalAuthoringReferences(mounts, u, entry).find(ref => ref.kind === 'face')?.url ?? ''
  }
  const cards = (people: readonly Entry[], archived = false) => people.map(entry => {
    const portrait = artFor(entry)
    const href = archived ? urlFor(u, 'characters', entry.id) : franchiseBoardURL(u, board, entry.canonId ?? entry.identity ?? entry.id)
    return `<a class="entry" href="${href}" data-entry data-search="${html([entry.name, entry.tierLabel ?? entry.tier].join(' '))}"><div class="entry-image">${cover(portrait, '')}</div><div class="entry-text"><strong>${html(entry.name)}</strong>${entry.spot ? '<span>Spot ' + entry.spot + '</span>' : ''}</div></a>`
  }).join('')
  const sections = [...tiers].map(([tier, label]) =>
    `<section class="tier" data-tier><h2>${html(label)}</h2><div class="cast-grid">${cards(members.filter(member => member.tier === tier))}</div></section>`).join('')
  const retired = !board.canonical && !dlc && u.slug === 'farm-life' && board.id === 'uma' ? entries(mounts, u, 'characters').filter(entry => entry.tier === 'Unranked' &&
    !board.members.some(member => member.identity === entry.identity)) : []
  const archive = retired.length ? `<details class="tier unranked" data-tier><summary>Unranked (${retired.length})</summary><div class="cast-grid">${cards(retired, true)}</div></details>` : ''
  const search = `<div class="list-tools"><label for="search">Find a character</label><input id="search" type="search" autocomplete="off"><span id="search-count" role="status">${members.length} ranked</span></div>`
  return frame(board.label, [{ label: u.title, href: urlFor(u) }, { label: board.label }],
    headline(board.label, members.length + (dlc ? ' DLC' : ' official') + ' · Ranker ' + board.revision) + search +
    (board.soulNames ? '' : '<nav class="tabs" aria-label="Roster"><a href="' + franchiseBoardURL(u, board) + (dlc ? '' : '" aria-current="page') + '">Official roster</a><a href="' +
      franchiseBoardURL(u, board) + '?roster=dlc' + (dlc ? '" aria-current="page' : '') + '">DLC</a></nav>') +
    (sections || '<p class="empty">No ranked characters.</p>') + archive +
    '<p class="empty" id="no-results" hidden>No matching entries.</p>', u.accent, 'gallery.mjs')
}
const tabs = { art: 'Base Art', splash: 'Splash Art', expressions: 'Expressions' } as const
type Tab = keyof typeof tabs
function expressionCard(crop: ReturnType<typeof approvedFaceEmotes>[number], subject: string) {
  return `<figure class="work"><a class="work-image" href="${html(crop.url)}" target="_blank" rel="noopener"><img src="${html(crop.url)}" width="${crop.width}" height="${crop.height}" alt="${html(subject + ' · ' + crop.label)}" loading="lazy" decoding="async"></a><figcaption>${html(crop.label)}</figcaption></figure>`
}
const emptyEmotes = '<p class="empty">No current Spring expressions yet.</p>'
function facialExpressionPanel(mounts: Mounts, universe: Universe, entry: Entry) {
  const catalog = localComponents(mounts.art)
  const game = ART_UNIVERSES.find(x => x.legacy === universe.slug)?.id
  const subject = entry.canonId ?? entry.identity ?? entry.id
  const selected = catalog && game ? catalog.members.get(game+'_'+subject) : undefined
  const emotes = selected ? faceEmoteExpressions.flatMap(key=>{
    const face=selected.find(x=>x.expression===key)
    if(!face)return []
    return [{url:'/_gallery/album/'+face.objectKey,expression:key,label:key[0]!.toUpperCase()+key.slice(1),
      width:face.dimensions[0],height:face.dimensions[1]}]
  }) : []
  const live = emotes.length ? `<section class="album-group"><h2>Spring expressions</h2><div class="expression-grid emote-grid">${emotes.map(crop => expressionCard(crop, entry.name)).join('')}</div></section>` : ''
  return live || emptyEmotes
}
function originalPage(mounts: Mounts, u: Universe, parts: string[], search: URLSearchParams): string | null {
  const [collectionId, rankId, characterId, extra] = parts
  if (!collectionId || extra !== undefined) return null
  const found = originalCollections(mounts.work, u.slug).find(item => item.collection.id === collectionId)
  if (!found) return null
  const { folder, collection } = found, base = urlFor(u) + '/originals/' + collection.id
  const crumbs: Crumb[] = [{ label: u.title, href: urlFor(u) }, { label: collection.title, href: base }]
  const replacements = new Map(Object.entries(collection.albumReplacements ?? {}))
  const byId = new Map(collection.characters.map(character => [character.id, character]))
  const sourceRanks = new Map([...replacements].map(([id, replacement]) => [replacement, byId.get(id)!.rank]))
  const members = (rank: string) => collection.characters.filter(character => character.rank === rank && !character.archived)
  const albums = (rank: string) => members(rank).filter(character => !sourceRanks.has(character.id))
    .map(character => byId.get(replacements.get(character.id) ?? character.id)!)
  if (!rankId) {
    const tiles = collection.ranks.flatMap(rank => {
      const people = albums(rank.id)
      if (!people.length && members(rank.id).length) return []
      const coverArt = people.flatMap(character => originalWorks(mounts, originalCharacterFolder(folder, character), 'art')).find(work => work.status === 'Approved')
      return [tile({ label: rank.label, detail: `${people.length} ${people.length === 1 ? rank.singular.toLowerCase() : rank.label.toLowerCase()}`, to: base + '/' + rank.id, image: coverArt?.url ?? '', accent: u.accent })]
    })
    return frame(collection.title, crumbs, headline(collection.title, [collection.subtitle, collection.description].filter(Boolean).join(' · ')) + `<div class="tiles">${tiles.join('')}</div>`, u.accent)
  }
  const rank = collection.ranks.find(item => item.id === rankId)
  if (!characterId) {
    if (!rank) return null
    crumbs.push({ label: rank.label, href: base + '/' + rank.id })
    const listed = albums(rank.id)
    const people = listed.length ? listed : members(rank.id)
    const sections = collection.courts.flatMap(court => {
      const members = people.filter(character => character.court === court.id)
      if (!members.length) return []
      return [`<section class="tier" data-tier><h2>${html(court.title)}</h2>${court.description ? `<p>${html(court.description)}</p>` : ''}<div class="cast-grid">${members.map(character => {
        const picture = originalWorks(mounts, originalCharacterFolder(folder, character), 'art').find(work => work.status === 'Approved')
        const parent = character.serves ? byId.get(character.serves) : undefined
        const design = [character.archetype, character.animal, character.variant].filter(Boolean).join(' · ')
        return `<a class="entry" href="${base}/${sourceRanks.get(character.id) ?? rank.id}/${character.id}" data-entry data-search="${html([character.name, character.title, court.title, design, parent?.name].filter(Boolean).join(' '))}"><div class="entry-image">${cover(picture?.url ?? '', '')}</div><div class="entry-text"><strong>${html(character.name)}</strong>${character.title ? `<span>${html(character.title)}</span>` : ''}${design ? `<span>${html(design)}</span>` : ''}${parent ? `<span>Serves ${html(parent.name)}</span>` : ''}<span>${picture?.status ?? 'Not authored yet'}</span></div></a>`
      }).join('')}</div></section>`]
    }).join('')
    const controls = `<div class="list-tools"><label for="search">Find a character</label><input id="search" type="search" autocomplete="off"><span id="search-count" role="status">${people.length} results</span></div>`
    return frame(rank.label, crumbs, headline(rank.label, `${collection.title} · ${people.length} characters`) + controls + sections + '<p class="empty" id="no-results" hidden>No matching entries.</p>', u.accent, 'gallery.mjs')
  }
  const character = byId.get(characterId)
  if (!character || (character.rank !== rankId && character.storage?.rank !== rankId && sourceRanks.get(character.id) !== rankId)) return null
  const own = originalCharacterFolder(folder, character), court = collection.courts.find(item => item.id === character.court)!
  const parent = character.serves ? byId.get(character.serves) : undefined
  const albumRank = collection.ranks.find(item => item.id === (sourceRanks.get(character.id) ?? character.rank))!
  crumbs.push({ label: albumRank.label, href: base + '/' + albumRank.id }, { label: character.name })
  const requested = search.get('view'), tab: OriginalTab = requested && Object.hasOwn(originalTabs, requested) ? requested as OriginalTab : 'art'
  const memberURL = base + '/' + albumRank.id + '/' + character.id
  const nav = `<nav class="tabs" aria-label="Album sections">${Object.entries(originalTabs).map(([key, title]) => `<a href="${memberURL}${key === 'art' ? '' : '?view=' + key}"${key === tab ? ' aria-current="page"' : ''}>${title}</a>`).join('')}</nav>`
  const approvedOnly = collection.approvedAlbumsOnly === true
  const expressions = tab === 'expressions' ? facialExpressionPanel(mounts, u, originalEntry(folder, collection, character)) : undefined
  const files = tab === 'expressions' ? [] : originalWorks(mounts, own, tab, approvedOnly)
  const emptyLabel = approvedOnly ? `No approved ${originalTabs[tab].toLowerCase()} yet.` : `No ${originalTabs[tab].toLowerCase()} authored yet.`
  let panel = files.length ? artGrid(files) : `<p class="empty">${html(emptyLabel)}</p>`
  if (expressions) panel = expressions
  const parentURL = parent ? `${base}/${sourceRanks.get(parent.id) ?? parent.rank}/${parent.id}` : ''
  const serving = collection.ranks.filter(childRank => childRank.parentRank === character.rank).flatMap(childRank => {
    const children = members(childRank.id).filter(child => child.serves === character.id)
    if (!children.length) return []
    return [`<p>${html(childRank.label)} ${children.map(child => `<a href="${base}/${sourceRanks.get(child.id) ?? child.rank}/${child.id}">${html(child.name)}</a>`).join(' · ')}</p>`]
  }).join('')
  const briefURL = '/' + relative(mounts.work, own).split(/[\\/]/).map(encodeURIComponent).join('/') + '/brief.md'
  const context = [character.title, albumRank.singular, court.title, character.archetype, character.animal, character.variant, character.archived ? 'Archive' : ''].filter(Boolean).join(' · ')
  const relationships = (parent ? `<p>Serves <a href="${parentURL}">${html(parent.name)}</a></p>` : '') + serving
  const brief = character.animal && character.brief ? `<p><a href="${briefURL}">Authoring brief</a></p>` : ''
  return frame(character.name, crumbs, headline(character.name, context) + (relationships || brief ? `<div class="album-relationships">${relationships}${brief}</div>` : '') + nav + `<section class="${tab === 'splash' ? 'splash' : 'album'}" aria-label="${originalTabs[tab]}">${panel}</section>`, u.accent)
}
function memberPage(mounts: Mounts, u: Universe, type: ArtType, entry: Entry, tab: Tab, board?: FranchiseGalleryBoard) {
  const springRoster = usesFarmSpringBase(mounts, u)
  const newFranchiseAlbum = board?.members.some(member => member.identity === entry.identity && member.album === 'franchise')
  const farmTranslation = u.slug === 'farm-life' && newFranchiseAlbum
  const cleanQuestAlbum = u.slug === 'high-fantasy' && /[/\\]franchise-cast[/\\]/.test(entry.folder)
  const label = board?.label ?? artTypes[type].label
  const lib = library(mounts, u, type)
  const labels = tabs
  const placement = board && groupKeys.some(id=>id===board.id) && tierKeys.some(key=>key===entry.tier) ? board : undefined
  const base = placement ? memberPath(u,placement,entry) : board ? franchiseBoardURL(u, board, entry.canonId ?? entry.identity ?? entry.id) : urlFor(u, type, entry.id)
  const nav = `<nav class="tabs" aria-label="Album sections">${Object.entries(labels).map(([value, name]) =>
    `<a href="${base}${value === 'art' ? '' : '/' + artSection(value)}"${tab === value ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>`
  const splash = tab === 'splash'
  const subject = entry
  const files = tab === 'expressions' ? [] : lib.files(subject, splash)
  const canonical = files.some(file => file.albumId)
  const publishedAlbum = tab === 'art' && (canonical || files.some(file => file.status === 'Published'))
  const showBaseReferences = tab === 'art' && !publishedAlbum && (u.slug !== 'high-fantasy' || !files.some(file => file.status === 'Approved'))
  const numbered = tab === 'art' ? files.filter(file => file.baseArtNumber !== undefined) : []
  const completeCyberpunkWardrobe = u.slug === 'cyberpunk' && cyberpunkCoreBaseArtNumbers
    .every(number => numbered.some(file => file.baseArtNumber === number))
  const baseline = tab === 'art' && !publishedAlbum && u.slug === 'cyberpunk' && !springRoster ? lib.baseline(entry) : ''
  let panel = tab === 'art' ? '' : files.length ? artGrid(files)
    : `<p class="empty">No splash art yet.</p>`
  if (canonical && tab === 'splash') {
    panel = baseArtGroups(u.slug,files).map(({title,works}) =>
      '<section class="album-group"><h2>'+html(title)+'</h2>'+artGrid(works,false,base)+'</section>').join('')
  }
  if (tab === 'expressions') {
    const spring = localAlbums(mounts.art)?.select({game:worldSlug(u),subject:entry.canonId??entry.identity??entry.id,section:'seasonal',slot:'spring',form:'base'})
    panel = (spring?'<p class="spring-reference"><a href="'+html(base)+'/base-art#'+html(spring.id)+'">Spring base</a> · Shared across the album</p>':'') + (facialExpressionPanel(mounts,u,entry) ?? emptyEmotes)
  }
  if (tab === 'art') {
    const reference = baseline ? `<a class="baseline-link" href="${html(baseline)}" target="_blank" rel="noopener">Open full-body baseline ${chevron}</a>` : ''
    panel = !files.length && board?.soulNames ? '<p class="empty">No published Base Art found. Run pnpm gallery:refresh to update the catalog.</p>'
      : files.length ? baseArtGroups(u.slug, files).map(({ title, works }) =>
      `<section class="album-group"><h2>${title}</h2>${artGrid(works,false,base)}</section>`).join('') + reference
      : lib.approvedWardrobeOnly && !entry.rankerReference
      ? '<p class="empty">No approved looks yet.</p>' + reference : baseline
      ? `<figure class="work single"><a class="work-image" href="${html(baseline)}" target="_blank" rel="noopener">${cover(baseline, entry.name + ' baseline')}</a><figcaption><strong>Full-body baseline</strong></figcaption></figure>`
      : '<p class="empty">No character art yet.</p>'
  }
  if (farmTranslation && tab !== 'art') {
    const base = farmTranslationBaseline(mounts, entry)
    panel = (base
      ? `<p class="authoring-reference">Approved Farm baseline · <a href="${html(base)}" target="_blank" rel="noopener">Open baseline</a></p>`
      : '<p class="authoring-reference">Approve a Farm baseline in Base Art to start this section.</p>') + panel
  }
  const questPins = showBaseReferences && u.slug === 'high-fantasy' && !board?.soulNames ? questReferencePins(mounts, entry) : []
  if (questPins.length) {
    const references = questPins.map(source =>
      `<figure class="work"><a class="work-image" href="${html(source.url)}" target="_blank" rel="noopener">${cover(source.url, source.label)}</a><figcaption><strong>${html(source.label)}</strong><span>Reference only</span></figcaption></figure>`).join('')
    panel = `<section class="album-group"><h2>Base references</h2><div class="work-grid">${references}</div></section>` + (files.length ? panel : '')
  } else if (showBaseReferences && springRoster && !completeCyberpunkWardrobe) {
    const source = farmSpringBaseReference(mounts, entry) ?? (!isOfficialTier(entry.tier) ? questFarmSpringReference(mounts, entry) : undefined)
    const reference = source
      ? `<figure class="work single"><a class="work-image" href="${html(source.url)}" target="_blank" rel="noopener">${cover(source.url, source.label)}</a><figcaption><strong>${html(source.label)}</strong><span>Reference only</span></figcaption></figure>`
      : '<p class="empty">Farm Spring reference pending.</p>'
    const section = '<section class="album-group"><h2>Base reference</h2>' + reference + '</section>'
    panel = numbered.length ? panel + section : section + (files.length ? panel : '')
  }
  if (tab === 'art' && !publishedAlbum && u.slug === 'farm-life') {
    const references = singleOutfitReviews.filter(outfit => !retiredFarmAlbumOutfit(outfit.key)).map(outfit => {
      try {
        const reference = farmSingleOutfitReference(mounts.work, outfit.key)
        return `<p class="authoring-reference"><a href="${outfitReviewURL(u, outfit, board?.id)}#${outfit.key}-reference">${outfit.label} reference · ${html(reference.variantId)}</a></p>`
      } catch { return '' }
    }).join('')
    panel = references + panel
  }
  if (showBaseReferences && !board?.soulNames && (springRoster || u.slug !== 'cyberpunk' || entry.franchiseReference)) {
    const originals = originalAuthoringReferences(mounts, u, entry)
    const questFallback = u.slug === 'high-fantasy' && !springRoster && !questPins.length
    const spring = questFallback ? questFarmSpringReference(mounts, entry) : undefined
    const refs = spring ? [...originals.filter(ref => ref.kind === 'art'), spring, ...originals.filter(ref => ref.kind === 'face')] : originals
    const figures = refs.map(ref => `<figure class="work"><a class="work-image" href="${html(ref.url)}" target="_blank" rel="noopener">${cover(ref.url, ref.label)}</a><figcaption><strong>${html(ref.label)}</strong></figcaption></figure>`).join('')
    if (figures || questFallback) {
      const label = questFallback ? 'Base references' : 'Original references'
      const pending = questFallback && !spring ? '<p class="empty">Farm Spring reference pending.</p>' : ''
      const grid = (figures ? `<div class="work-grid">${figures}</div>` : '') + pending
      panel = files.length || springRoster ? panel + `<details class="album-group"><summary>${label}</summary>${grid}</details>`
        : `<section class="album-group"><h2>${label}</h2>${grid}</section>`
    }
  }
  if (!canonical && u.slug === 'high-fantasy' && tab === 'splash') {
    const folder = join(entry.folder, 'splash-art')
    const references = albumInputReferences(mounts, folder, entry.canonId ?? entry.identity ?? entry.id)
    panel = (references.length ? `<p class="authoring-reference">Approved Quest base: ${references.map(ref => `<a href="${html(ref.url)}" target="_blank" rel="noopener">${html(ref.label)}</a>`).join(' · ')}</p>`
      : '<p class="authoring-reference">An approved Quest base is needed before authoring this section.</p>') + panel
  }
  const context = placement ? tierTitle(entry.tier)+' · '+groupTitle(placement.id) : entry.tierLabel ?? entry.tier
  const rosterCrumbs = placement ? [
    {label:tierTitle(entry.tier),href:tierRoot(u,entry.tier)},
    {label:groupTitle(placement.id),href:tierRoot(u,entry.tier)+'/'+placement.id}
  ] : [{label,href:board ? franchiseBoardURL(u,board):urlFor(u,type)}]
  return frame(entry.name, [{ label: titleFor(u), href: urlFor(u) }, ...rosterCrumbs, { label: entry.name }],
    headline(entry.name, context) + nav + `<section class="${splash ? 'splash' : 'album'}" aria-label="${labels[tab]}">${panel}</section>`,
    u.accent)
}
export function franchiseTierPage(mounts: Mounts, plan: unknown, board: string | null, dlc = false) {
  const { boards, release } = franchiseTierBoards(plan)
  const selected = boards.find(({ id }) => id === board) ?? boards[0]
  const crumbs = [{ label: 'Franchise tiers' }]
  if (!selected) return frame('Franchise tiers', crumbs, headline('Franchise tiers') + '<p class="empty">Pull the current Ranker plan to see franchise tiers.</p>')
  const nav = '<nav class="tabs" aria-label="Franchise boards">' + boards.map(({ id, label }) =>
    '<a href="?board=' + id + (dlc ? '&amp;roster=dlc' : '') + '"' +
    (id === selected.id ? ' aria-current="page"' : '') + '>' + html(label) + '</a>').join('') + '</nav>'
  const boardQuery = '?board=' + selected.id
  const scopes = '<nav class="tabs" aria-label="Roster">' +
    '<a href="' + boardQuery + '"' + (dlc ? '' : ' aria-current="page"') + '>Official</a>' +
    '<a href="' + boardQuery + '&amp;roster=dlc"' + (dlc ? ' aria-current="page"' : '') + '>DLC</a></nav>'
  const albums = new Map<string, { href: string; label: string }[]>()
  const references = new Map<string, NonNullable<Entry['franchiseReference']>>()
  for (const universe of universes) {
    const active = franchiseGalleryBoards(mounts, universe, dlc)
    for (const board of active) for (const entry of board.members) {
      const identity = entry.identity ?? entry.id
      const links = albums.get(identity) ?? []
      links.push({ href: franchiseBoardURL(universe, board, identity), label: universe.title + ' · ' + board.label })
      albums.set(identity, links)
      if (entry.franchiseReference) references.set(identity, entry.franchiseReference)
    }
    if (active.length) continue
    for (const entry of entries(mounts, universe, 'characters')) {
      if (!entry.identity) continue
      const link = { href: urlFor(universe, 'characters', entry.id), label: universe.title + ' · ' + artTypes.characters.label }
      const existing = albums.get(entry.identity)
      if (existing) existing.push(link)
      else albums.set(entry.identity, [link])
    }
  }
  const sections = selected.tiers.filter(tier => isOfficialTier(tier.tier) !== dlc).map(({ label, picks }) => {
    const cards = picks.map(({ spot, identity, id, name, franchise, face, art }) => {
      const pinned = references.get(identity) ?? { art, face, release }
      const reference = franchiseReference(mounts, pinned.art, pinned.release), portrait = franchiseReference(mounts, pinned.face, pinned.release)
      const links = (albums.get(identity) ?? albums.get(id) ?? []).map(({ href, label }) =>
        '<a href="' + html(href) + '">' + html(label) + '</a>').join('')
      const picture = '<div class="entry-image">' + cover(portrait, name) + '</div>'
      return '<article class="entry">' + (reference ? '<a href="' + html(reference) + '" aria-label="Source art for ' + html(name) + '">' + picture + '</a>' : picture) +
        '<div class="entry-text"><strong>' + html(name) + '</strong><span>Spot ' + spot + ' · ' + html(franchise) + '</span>' + links + '</div></article>'
    }).join('')
    return '<section class="tier"><h2>' + html(label) + '</h2>' +
      (cards ? '<div class="cast-grid">' + cards + '</div>' : '<p class="empty">No ranked characters.</p>') + '</section>'
  }).join('')
  return frame('Franchise tiers', crumbs, headline('Franchise tiers') + nav + scopes + sections)
}
function outfitPairPanel(splashUrl: string, baseUrl: string, splashLabel: string, baseLabel: string) {
  const figures = ([[splashUrl, splashLabel], [baseUrl, baseLabel]] as const).map(([url, label]) =>
    `<figure class="work"><a class="work-image work-image--framed" href="${html(url)}" target="_blank" rel="noopener">${cover(url, label)}</a><figcaption>${label}</figcaption></figure>`).join('')
  return `<div class="pajama-reference-grid">${figures}</div>`
}
export async function renderGalleryPage(mounts: Mounts, pathname: string, search: URLSearchParams) {
  const lineup = /^\/character-art\/uma-farm\/outfit-reviews\/tier-([1-4])\/(kimono|wedding)\/?$/.exec(pathname)
  if (lineup?.[2] === weddingReview.key) return null
  if (lineup) {
    const outfit = compactOutfitReviews.find(review => review.key === lineup[2])!
    return outfitLineupPage(mounts, universes.find(u => u.slug === 'farm-life')!, outfit, officialTiers[Number(lineup[1]) - 1]!, search)
  }
  const compact = /^\/character-art\/uma-farm\/outfit-reviews\/tier-([1-4])\/(spring|summer|fall|winter)\/?$/.exec(pathname)
  if (compact) {
    const tier = officialTiers[Number(compact[1]) - 1]!
    const season = seasonalOutfitReviews.find(outfit => outfit.key === compact[2])!
    return seasonalReviewPage(mounts, universes.find(u => u.slug === 'farm-life')!, season, tier)
  }
  const review = /^\/character-art\/uma-farm\/outfit-reviews\/([^/]+)\/?$/.exec(pathname)
  if (!review) return galleryPage(mounts, pathname, search)
  if (review[1] === weddingReview.key) return null
  const outfit = outfitReviews.find(outfit => outfit.key === review[1])
  const farm = universes.find(u => u.slug === 'farm-life')!
  if (review[1] === 'pajamas') {
    if (!farmPajamaReview(mounts.work)) return null
    return frame('Pajamas · VAR', [{ label: farm.title, href: urlFor(farm) }, { label: 'Pajamas · VAR' }],
      headline('Pajamas · VAR', 'One shared pajama reference across all Farm boards') +
      outfitPairPanel(farmPajamaMediaPath + 'splash.png', farmPajamaMediaPath + 'base.png', 'Approved bedroom splash', 'Approved pajama base'), farm.accent)
  }
  return outfit ? outfitReviewPage(mounts, farm, outfit, search) : null
}
function sharedEnemyPage(mounts: Mounts, u: Universe, suffix: string | undefined, selected: SharedEnemySection, search: URLSearchParams) {
  const world = worldSlug(u), root = '/enemy-art/' + world, index = sharedEnemyIndex(mounts.work, world)
  const crumbs = [{ label: 'Enemy Art', href: '/enemy-art' }, { label: u.title, href: root }]
  if (!index) return frame(u.title + ' Enemy Art', crumbs, headline(u.title + ' Enemy Art') +
    '<p class="empty">The shared Ranker roster is awaiting a local sync.</p>', u.accent)
  const names: Readonly<Record<string, string>> = { queen: 'Queen', herald: 'Herald', lieutenant: 'Lieutenant' }
  const rank = (slot: typeof index.slots[number]) => (names[slot.rank] ?? slot.rank) + (slot.rank === 'queen' ? '' : ' ' + slot.number)
  const context = (slot: typeof index.slots[number]) => slot.reserved ? 'DLC' : 'Act ' + slot.act +
    (slot.party ? ' · Party ' + slot.party : slot.pair ? ' · ' + slot.pair : '')
  if (suffix && sharedEnemySlotId.test(suffix)) {
    const slot = index.slots.find(slot => slot.id === suffix)
    if (!slot) return null
    const nav = '<nav class="tabs" aria-label="Album sections">' + Object.entries(sharedEnemySections).filter(([key])=>key!=='sprites'&&key!=='expressions').map(([id, { label }]) =>
      '<a href="' + root + '/' + slot.id + '/' + id + '"' + (id === selected ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') + '</nav>'
    const works = sharedEnemyArt(mounts, world, slot.id, selected)
    const name = slot.variant + ' · ' + rank(slot)
    return frame(name, [...crumbs, { label: name }], headline(name, context(slot)) + nav +
      (works.length ? artGrid(works) : '<p class="empty">No authored art in this section yet.</p>'), u.accent)
  }
  const dlc = search.get('dlc') === '1'
  const sections = index.courts.map(court => '<section class="tier"><h2>' + html(court.home) + '</h2>' +
    (['outer', 'inner'] as const).map(position => {
      const allSlots = index.slots.filter(slot => slot.system === court.system && slot.position === position)
      const cards = allSlots.filter(slot => dlc || !slot.reserved).map(slot =>
        '<a class="entry" href="' + root + '/' + slot.id + '"><div class="entry-text"><strong>' + html(rank(slot)) +
          '</strong><span>' + html(context(slot)) + '</span></div></a>').join('')
      return '<section class="album-group"><h3>' + html(allSlots[0]?.variant ?? position) + ' · ' + position +
        '</h3><div class="cast-grid">' + cards + '</div></section>'
    }).join('') + '</section>').join('')
  const count = index.slots.filter(slot => !slot.reserved).length
  return frame(u.title + ' Enemy Art', crumbs, headline(u.title + ' Enemy Art', count + ' active · ' + (index.slots.length - count) + ' DLC') +
    '<nav class="tabs" aria-label="DLC visibility"><a href="' + root + (dlc ? '">Hide DLC' : '?dlc=1">Show DLC') + '</a></nav>' + sections, u.accent)
}
export function galleryPage(mounts: Mounts, pathname: string, search: URLSearchParams) {
  if (retiredRoute(pathname,search)) return null
  if (pathname === '/' || pathname === '/index.html' || /^\/character-art\/?$/.test(pathname)) return homePage(mounts)
  if (pathname === '/enemy-art' || pathname === '/enemy-art/') {
    const list = albumGames.map(u =>
      tile({ label: u.title, detail: 'Enemy Art', to: '/enemy-art/' + worldSlug(u), accent: u.accent, image: '' }))
    return frame('Enemy Art', [], headline('Enemy Art') + '<div class="tiles">' + list.join('') + '</div>')
  }
  const enemy = /^\/enemy-art\/(uma-farm|uma-cyberpunk|uma-quest)(?:\/([a-z0-9.\-]+))?(?:\/(base-art|splash-art))?\/?$/.exec(pathname)
  if (enemy) {
    const universe = universes.find(u => worldSlug(u) === enemy[1])!
    if (enemy[2] && !sharedEnemySlotId.test(enemy[2]) && !Object.hasOwn(sharedEnemySections, enemy[2])) return null
    return sharedEnemyPage(mounts, universe, enemy[2], (enemy[3] ?? 'base-art') as SharedEnemySection, search)
  }
  const parts = pathname.replace(/\/$/, '').split('/')
  const [, prefix, slug, list, id, extra] = parts
  if (prefix !== 'gallery' && prefix !== 'character-art') return null
  const current = prefix === 'character-art'
  const universe = universes.find(item => (current ? worldSlug(item) : item.slug) === slug)
  if (!universe) return null
  if(current && /^tier-[1-4]$/.test(list??'')){
    const boards=canonAlbumBoards(mounts,universe)
    if (!boards || parts.length>7 || !list) return null
    const tier='T'+list.slice(-1)
    if(!extra) return tierRoster(mounts,universe,boards,tier,id)
    const board=boards.find(x=>x.id===id)
    const member=board?.members.find(x=>x.tier===tier && (x.canonId??x.identity??x.id)===extra)
    if(!member||!board)return null
    const view=nativeSection(universe,parts[6]??search.get('view')??'art')
    if(!Object.hasOwn(tabs,view))return null
    return memberPage(mounts,universe,'characters',member,view as Tab,board)
  }
  if (list === 'originals') return originalPage(mounts, universe, parts.slice(4), search)
  if (extra !== undefined && (!current || !id || parts.length !== 6)) return null
  if (!list) return universePage(mounts, universe)
  if (current && list === 'checklist' && !id) return checklistPage(mounts,universe)
  {
    const dlc = current && !localAlbums(mounts.art) && search.get('roster') === 'dlc'
    const includeAllDlc = current && (Boolean(id) || dlc)
    const canon = (!dlc || /^group-[1-5]$/.test(list)) && (/^(?:group-[1-5]|characters)$/.test(list) || franchiseBoardIds.some(board => board === list))
      ? canonAlbumBoards(mounts, universe) : undefined
    const matches = (entry: FranchiseBoardEntry) => id === entry.canonId || id === entry.identity || id === entry.id
    const canonBoard = list === 'characters'
      ? canon?.find(item => id ? item.members.some(matches) : item.sourceBoard === 'uma')
      : canon?.find(item => (item.id === list || item.sourceBoard === list) && (!id || item.members.some(matches)))
    const legacy = canonBoard || /^group-[1-5]$/.test(list) ? [] : franchiseGalleryBoards(mounts, universe, includeAllDlc)
    const board = canonBoard ?? (list !== 'characters' ? legacy.find(item => item.id === list)
      : legacy.find(item => id ? item.members.some(matches) : item.id === 'uma'))
    if (board?.soulNames && !id && canon) {
      const links = tierKeys.map(tier => tile({
        label: tierTitle(tier),
        detail: board.members.filter(member => member.tier === tier).length + ' characters',
        to: tierRoot(universe,tier) + '/' + board.id, accent: universe.accent, image: ''
      }))
      const group = groupTitle(board.id)
      return frame(group, [{label:titleFor(universe),href:urlFor(universe)},{label:group}],
        headline(group) + '<div class="tiles">' + links.join('') + '</div>', universe.accent)
    }
    if (board && !id) return franchiseBoardPage(mounts, universe, board, board.soulNames ? false : dlc)
    const member = board?.members.find(matches)
    if (board && member) {
      const view = nativeSection(universe, extra ?? search.get('view') ?? 'art')
      const type = 'characters'
      const tab = (view === 'expressions' || view === 'splash' ? view : 'art')
      return memberPage(mounts, universe, type, member, tab, board)
    }
  }
  if (list !== 'characters') return null
  const type = 'characters'
  const roster = entries(mounts, universe, type)
  if (!id) return listPage(mounts, universe, type, visibleLegacyEntries(universe, roster))
  const character = roster.find(item => item.identity === id || item.id === id)
  if (!character) return null
  const view = nativeSection(universe, extra ?? search.get('view') ?? 'art')
  const tab = (view === 'expressions' || view === 'splash' ? view : 'art')
  return memberPage(mounts, universe, type, character, tab)
}
