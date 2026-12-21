import { sharedEnemyArt, sharedEnemyIndex, sharedEnemySections, sharedEnemySlotId, sharedEnemySource, type SharedEnemySection } from './shared-enemy-albums.js'
import { artRoleOf, artRoles, artSection, nativeSection, worldSlug } from './art-layout.js'
import { isLieutenantAlbum, lieutenantAlbums, officialTiers, isOfficialTier, rankedAlbums } from './ranker-album-data.js'
import { franchiseBoardIds, franchiseTierBoards } from './franchise-tiers.js'
import { farmSingleOutfitReference, verifyFarmSingleOutfitReference } from './farm-single-outfit.js'
import { farmPajamaMediaPath, farmPajamaReview } from './farm-pajama-style.js'
import { workFileURL } from './gallery-lib.js'
import { farmSeasonalVariantFor, installedFarmSeasonalLineup, isFarmSeason } from './farm-seasonal-lineup.js'
import { retiredFarmAlbumOutfit } from './farm-base-art.mjs'
import { baseArtGroups, cyberpunkCoreBaseArtNumbers } from './base-art-groups.mjs'
import { galleryDocument } from './gallery-documents.js'
import { platformContent } from '../paths.mjs'
import { join } from 'node:path'
import { relative } from 'node:path'
import { artTypes, artTypePresentation, albumInputReferences, originalAuthoringReferences, questFarmSpringReference, questReferencePins, farmTranslationBaseline, farmSpringBaseReference, usesFarmSpringBase, castAlbumEntries, franchiseReference, franchiseGalleryBoards, categories, categoryEntry, entries, library, universes, type ArtType, type Entry, type Mounts, type FranchiseBoardEntry, type FranchiseGalleryBoard, type Universe, type Work, type Portrait } from './gallery-data.js'
import { artCategories, categoriesFor, isArtCategory, supportsCategory, type ArtCategory } from './art-categories.js'
import { FACINGS, spriteAlbum } from './combat-sprites.js'
import { QUARTER_VIEWS } from './complete-combat-sprites.js'
import { staticSpriteAlbum } from './static-combat-sprites.js'
import { duoLibrary } from './gallery-duos.js'
import { galleryFarmSeasonalMasters, galleryOutfitCandidates, galleryOutfitTrials, type OutfitTrial } from './gallery-outfit-trials.js'
import type { DuoMember } from './duos.js'
import { originalCharacterFolder, originalCollections, originalEntry, originalPortraits, originalStudy, originalTabs, originalWorks, type OriginalTab } from './original-casts.js'
import { approvedFaceEmotes, profileCropGroups } from './profile-crops.js'

const html = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
const urlFor = (universe: Universe, type?: ArtType, id?: string) =>
  '/character-art/' + [worldSlug(universe), type ? artRoleOf(type)?.slug ?? type : undefined, id]
    .filter(Boolean).map(part => encodeURIComponent(part!)).join('/')
const franchiseBoardURL = (universe: Universe, board: FranchiseGalleryBoard, id?: string) =>
  urlFor(universe) + '/' + board.id + (id ? '/' + encodeURIComponent(id) : '')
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
<body class="${accent}"><a class="skip" href="#main">Skip to content</a><header class="top"><div class="top-inner"><a class="wordmark" href="/character-art">Character Art</a><a href="/enemy-art">Enemy Art</a><a href="/gallery/franchise-tiers">Franchise tiers</a><nav aria-label="Breadcrumb"><ol>${crumbs.map(({ label, href }) =>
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
const defaultLineupBoard = (outfit: CompactOutfitReview) => outfit.key === 'wedding' ? 'all' : 'uma'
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

async function outfitReviewPage(mounts: Mounts, u: Universe, outfit: OutfitReview, search: URLSearchParams) {
  const boards = franchiseGalleryBoards(mounts, u)
  const requested = search.get('board')
  const active = franchiseBoardIds.find(id => id === requested) ?? franchiseBoardIds[0]
  const board = boards.find(item => item.id === active)
  const seasonal = isFarmSeason(outfit.key) ? installedFarmSeasonalLineup(mounts.work) : undefined
  const tabs = `<nav class="tabs" aria-label="Franchise boards">${franchiseBoardIds.map(id =>
    `<a href="${outfitReviewURL(u, outfit, id)}"${id === active ? ' aria-current="page"' : ''}>${html(boards.find(item => item.id === id)?.label ?? id.toUpperCase())}</a>`).join('')}</nav>`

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
        const card = `<figure class="work" id="actor-${id}"><a class="work-image" href="${html(master.url)}" target="_blank" rel="noopener">${cover(master.url, entry.name)}</a>
          <figcaption><strong><a href="${album}">${html(entry.name)}</a></strong><span>${html(master.variantId ?? '')} · ${status}</span>
          <a href="/${html(seasonal.review)}#${master.variantId?.toLowerCase()}">Compare seasons</a></figcaption></figure>`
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
  const active = franchiseBoardIds.find(id => id === search.get('board')) ?? defaultLineupBoard(outfit)
  const boards = franchiseGalleryBoards(mounts, u)
  const boardLabel = (id: string) => boards.find(group => group.id === id)?.label ?? id.toUpperCase()
  const tierLabel = `Tier ${tier.slice(1)}`
  const all = active === 'all'
  const title = `${outfit.label} · ${tierLabel}${all ? '' : ` ${boardLabel(active)}`}`
  const tabIds = outfit.key === 'wedding' ? ['all', ...franchiseBoardIds] : franchiseBoardIds
  const sections = await Promise.all((all ? franchiseBoardIds : [active]).map(async boardId => {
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
  const sections = await Promise.all(franchiseBoardIds.map(async id => {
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

function artGrid(files: Work[], deferMedia = false) {
  return `<div class="work-grid">${files.map((file) => {
    const url = html(file.url), label = html(file.label)
    const framed = file.frame
    const picture = framed
      ? `<svg role="img" aria-label="${label}" width="${framed.width}" height="${framed.height}" viewBox="0 0 ${framed.width} ${framed.height}"><image href="${url}" width="${framed.width}" height="${framed.height}" transform="translate(${framed.x} ${framed.y}) scale(${framed.scale})"/></svg>`
      : cover(file.url, file.label, deferMedia ? file.alternatives ?? [] : undefined)
    return `<figure class="work"><a class="work-image${framed ? ' work-image--framed' : ''}" href="${url}" target="_blank" rel="noopener">${picture}</a><figcaption><strong>${label}</strong><span data-cover-status>${html(file.status)}</span></figcaption></figure>`
  }).join('')}</div>`
}

function pairing(entry: Entry, type: ArtType, universe?: Universe) {
  if (universe?.slug === 'high-fantasy') {
    const link = entry.relationships?.find(link => link.type === (type === 'characters' ? 'bosses' : 'characters'))
    return link ? 'Paired with ' + link.name : ''
  }
  if (!entry.opponent) return ''
  return (type === 'bosses' || universe?.slug === 'cyberpunk' ? 'Paired with ' : 'Opposes ') + entry.opponent
}

function relationships(mounts: Mounts, universe: Universe, entry: Entry) {
  if (!entry.relationships?.length) return ''
  const boards = franchiseGalleryBoards(mounts, universe, true)
  return `<nav class="cast-relations" aria-label="Related cast">${entry.relationships.map(link => {
    const board = boards.find(candidate => candidate.members.some(member => member.album === link.type && (member.identity === link.id || member.id === link.id)))
    const member = board?.members.find(candidate => candidate.album === link.type && (candidate.identity === link.id || candidate.id === link.id))
    const href = board && member ? franchiseBoardURL(universe, board, member.identity ?? member.id) : urlFor(universe, link.type, link.id)
    const label = universe.slug === 'high-fantasy' ? board?.label
      : universe.slug === 'cyberpunk' && link.type === 'bosses' ? 'Human' : link.label
    return `<a href="${href}">${label ? `<span>${html(label)}</span> ` : ''}${html(link.name)}</a>`
  }).join('')}</nav>`
}

function albumProfile(mounts: Mounts, universe: Universe, entry: Entry, lib: ReturnType<typeof library>) {
  if (universe.slug === 'high-fantasy') return ''
  return lib.baseProfile(entry) || originalAuthoringReferences(mounts, universe, entry).find(ref => ref.kind === 'face')?.url || ''
}

export function homePage(mounts: Mounts) {
  const tiles = universes.map((u) => {
    const roster = visibleLegacyEntries(u, entries(mounts, u, 'characters'))
    const lib = library(mounts, u, 'characters')
    const first = roster.find(entry => entry.tier !== 'Unranked')
    const boards = franchiseGalleryBoards(mounts, u)
    const count = boards.length ? boards.reduce((sum, board) => sum + visibleMembers(board).length, 0)
      : roster.filter(entry => entry.tier !== 'Unranked').length
    return tile({ label: u.title, detail: `${count} characters`, to: urlFor(u), accent: u.accent,
      image: first ? albumProfile(mounts, u, first, lib) || (usesFarmSpringBase(mounts, u) ? farmSpringBaseReference(mounts, first)?.url ?? ''
        : lib.cover(first)?.url ?? (lib.approvedWardrobeOnly && !first.rankerReference ? '' : lib.baseline(first))) : '' })
  })
  return frame('Character Art', [], headline('Character Art') + `<div class="tiles">${tiles.join('')}</div>`)
}

function universePage(mounts: Mounts, u: Universe) {
  const boards = franchiseGalleryBoards(mounts, u)
  const tiles = boards.length ? boards.map(board => {
    const members = visibleMembers(board)
    const first = members[0]
    const type = first?.album && first.album !== 'franchise' ? first.album : 'characters'
    const image = first ? albumProfile(mounts, u, first, library(mounts, u, type)) || (usesFarmSpringBase(mounts, u)
      ? farmSpringBaseReference(mounts, first)?.url ?? ''
      : originalAuthoringReferences(mounts, u, first).find(ref => ref.kind === 'face')?.url ?? '') : ''
    return tile({ label: board.label, detail: members.length + ' ranked', to: franchiseBoardURL(u, board), accent: u.accent, image })
  }) : artRoles.map(({ type: kind }) => {
    const people = visibleLegacyEntries(u, entries(mounts, u, kind)).filter(entry => entry.tier !== 'Unranked')
    return tile({ label: artRoleOf(kind)!.label, detail: `${people.length} in the cast`, to: urlFor(u, kind), accent: u.accent, image: '' })
  })
  if (u.slug === 'farm-life') {
    const duos = duoLibrary(mounts, u), first = duos.members[0]
    tiles.push(tile({ label: 'Duos', detail: `${duos.members.length} characters · ${duos.roster?.pairs.length ?? 0} shared pairs`, to: urlFor(u) + '/duos', accent: u.accent, image: first ? duos.profile(first) : '' }))
  }
  for (const { collection } of originalCollections(mounts.work, u.slug)) {
    tiles.push(tile({ label: collection.title, detail: [collection.subtitle, `${collection.characters.length} original characters`].filter(Boolean).join(' · '), to: urlFor(u) + '/originals/' + collection.id, accent: u.accent, image: '' }))
  }
  let archive = ''
  if (boards.length && (u.slug === 'high-fantasy' || boards[0]?.canonical)) {
    const ranked = new Set(franchiseGalleryBoards(mounts, u, true).flatMap(board => board.members.map(member => member.identity)))
    const earlier = (['characters', 'bosses', 'lieutenants'] as const).flatMap(type =>
      visibleLegacyEntries(u, castAlbumEntries(mounts, u, type)).filter(entry => !ranked.has(entry.identity))
        .map(entry => ({ name: entry.name, href: urlFor(u, type, entry.id) })))
      .sort((a, b) => a.name.localeCompare(b.name))
    if (earlier.length) archive = `<details class="tier unranked"><summary>Earlier albums (${earlier.length})</summary><ul>${
      earlier.map(entry => `<li><a href="${entry.href}">${html(entry.name)}</a></li>`).join('')
    }</ul></details>`
  }
  const reviews = u.slug === 'farm-life' ? `<section class="outfit-review-home"><h2>Outfit reworks</h2>${outfitReviewNav(u, undefined, undefined, {
    fourSeason: installedFarmSeasonalLineup(mounts.work)?.review, pajamas: farmPajamaReview(mounts.work),
  })}</section>` : ''
  return frame(u.title, [{ label: u.title }], headline(u.title) + reviews + `<div class="tiles">${tiles.join('')}</div>` + archive, u.accent)
}

function listPage(mounts: Mounts, u: Universe, type: ArtType, roster: Entry[]) {
  const lib = library(mounts, u, type)
  const deferredCovers = u.slug === 'cyberpunk' && type === 'bosses'
  const ranked = roster.filter(item => item.tier !== 'Unranked'), unranked = roster.filter(item => item.tier === 'Unranked')
  const tiers = new Map(ranked.map(entry => [entry.tier, entry.tierLabel || entry.tier]))
  const cards = (people: Entry[]) => people.map(item => {
    const candidates = deferredCovers ? lib.coverCandidates(item) : undefined
    const first = candidates ? candidates[0] : lib.cover(item)
    const image = albumProfile(mounts, u, item, lib) || (first?.url ?? (lib.approvedWardrobeOnly && !item.rankerReference ? '' : lib.baseline(item)))
    const paired = pairing(item, type, u)
    return `<a class="entry" href="${urlFor(u, type, item.id)}" data-entry data-search="${html([item.name, item.opponent ?? '', item.tier].join(' '))}"><div class="entry-image">${cover(image, '', candidates?.slice(1))}</div><div class="entry-text"><strong>${html(item.name)}</strong>${paired ? `<span>${html(paired)}</span>` : ''}<span data-cover-status>${first?.status ?? (image ? 'Baseline' : 'No image yet')}</span></div></a>`
  }).join('')
  const sections = [...tiers].map(([tier, label]) => `<section class="tier" data-tier><h2>${html(label || 'Cast')}</h2><div class="cast-grid">${cards(ranked.filter(item => item.tier === tier))}</div></section>`).join('')
  const archive = unranked.length ? `<details class="tier unranked" data-tier><summary>Unranked (${unranked.length})</summary><div class="cast-grid">${cards(unranked)}</div></details>` : ''
  const { label, singular } = artTypePresentation(mounts, u, type)
  const search = roster.length ? `<div class="list-tools"><label for="search">Find a ${singular.toLowerCase()}</label><input id="search" type="search" autocomplete="off"><span id="search-count" role="status">${ranked.length} ranked</span></div>` : ''
  const heading = label
  return frame(heading, [{ label: u.title, href: urlFor(u) }, { label }], headline(heading, u.slug === 'cyberpunk' && isLieutenantAlbum(type) ? `${lieutenantAlbums[type].duty} · ${ranked.length} in the cast` : `${ranked.length} in the cast`) +
    search + (sections || archive ? sections + archive : '<p class="empty">No cast entries yet.</p>') + '<p class="empty" id="no-results" hidden>No matching entries.</p>',
    u.accent, 'gallery.mjs')
}

function franchiseBoardPage(mounts: Mounts, u: Universe, board: FranchiseGalleryBoard, dlc = false) {
  const members = dlc ? board.members.filter(member => !isOfficialTier(member.tier)) : visibleMembers(board)
  const tiers = new Map(members.map(entry => [entry.tier, entry.tierLabel ?? entry.tier]))
  const libs = new Map<ArtType, ReturnType<typeof library>>()
  const springRoster = usesFarmSpringBase(mounts, u)
  const artFor = (entry: Entry | FranchiseBoardEntry) => {
    const type = 'album' in entry && entry.album !== 'franchise' ? entry.album : 'characters'
    const lib = libs.get(type) ?? library(mounts, u, type)
    libs.set(type, lib)
    const authored = albumProfile(mounts, u, entry, lib)
    if (authored) return authored
    const spring = springRoster ? farmSpringBaseReference(mounts, entry, false) : undefined
    if (spring) return spring.url
    const pinned = entry.franchiseReference
    const profile = pinned && franchiseReference(mounts, pinned.face, pinned.release)
    if (profile) return profile
    return lib.cover(entry)?.url ?? originalAuthoringReferences(mounts, u, entry).find(ref => ref.kind === 'face')?.url ?? ''
  }
  const cards = (people: readonly Entry[], archived = false) => people.map(entry => {
    const portrait = artFor(entry)
    const href = archived ? urlFor(u, 'characters', entry.id) : franchiseBoardURL(u, board, entry.identity ?? entry.id)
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
    '<nav class="tabs" aria-label="Roster"><a href="' + franchiseBoardURL(u, board) + (dlc ? '' : '" aria-current="page') + '">Official roster</a><a href="' +
    franchiseBoardURL(u, board) + '?roster=dlc' + (dlc ? '" aria-current="page' : '') + '">DLC</a></nav>' +
    (sections || '<p class="empty">No ranked characters.</p>') + archive +
    '<p class="empty" id="no-results" hidden>No matching entries.</p>', u.accent, 'gallery.mjs')
}

const tabs = { art: 'Base Art', expressions: 'Facial Expressions', splash: 'Splash Art' } as const
type Tab = keyof typeof tabs | ArtCategory
const franchiseAlbumCategories = new Set(['character-sprites', 'combat-sprites'])

function duoPanel(mounts: Mounts, u: Universe, key: string) {
  const lib = duoLibrary(mounts, u), member = lib.members.find(item => item.key === key)
  if (!member || !lib.roster) return '<p class="empty">No duo pairings yet.</p>'
  return `<div class="duo-grid">${lib.pairsFor(member).map(pair => {
    const partner = lib.roster!.members.find(item => pair.members.includes(item.id) && item.id !== member.id)!
    const files = lib.works(pair), photo = lib.profile(partner)
    const partnerURL = partner.role === 'character' ? urlFor(u, 'characters', partner.key) + '?view=duo-splash' : urlFor(u, 'bosses', libEntryId(mounts, u, partner))
    return `<article class="duo-card" data-duo="${html(pair.id)}"><header><a class="duo-partner" href="${partnerURL}">${cover(photo, partner.name)}<span><strong>With ${html(partner.name)}</strong><small>${files[0]?.status ?? 'Not authored yet'}</small></span></a></header>${files.length ? `<div class="splash">${artGrid(files)}</div>` : '<div class="duo-empty">Duo splash not authored yet.</div>'}</article>`
  }).join('')}</div>`
}

function libEntryId(mounts: Mounts, u: Universe, member: DuoMember) {
  return entries(mounts, u, 'bosses').find(entry => entry.id === member.id.slice('ally-'.length))?.id ?? ''
}

function duoListPage(mounts: Mounts, u: Universe, key?: string) {
  const lib = duoLibrary(mounts, u)
  if (key) {
    const member = lib.members.find(item => item.key === key)
    if (!member) return null
    return frame(member.name + ' · Duos', [{ label: u.title, href: urlFor(u) }, { label: 'Duos', href: urlFor(u) + '/duos' }, { label: member.name }], headline(member.name, `${lib.pairsFor(member).length} duo partners`) + duoPanel(mounts, u, key), u.accent)
  }
  const body = `<div class="list-tools"><label for="search">Find a character</label><input id="search" type="search" autocomplete="off"><span id="search-count" role="status">${lib.members.length} results</span></div><section class="tier"><div class="cast-grid duo-roster">${lib.members.map(member => `<a class="entry" data-entry data-search="${html(member.name + ' ' + member.tier)}" href="${urlFor(u)}/duos/${encodeURIComponent(member.key)}"><div class="entry-image">${cover(lib.profile(member), member.name)}</div><div class="entry-text"><strong>${html(member.name)}</strong><span>${lib.pairsFor(member).length} duo partners</span></div></a>`).join('')}</div></section><p class="empty" id="no-results" hidden>No matching entries.</p>`
  return frame('Duos', [{ label: u.title, href: urlFor(u) }, { label: 'Duos' }], headline('Duos', `${lib.members.length} characters · ${lib.roster?.pairs.length ?? 0} shared splashes`) + body, u.accent, 'gallery.mjs')
}

function portraitSetsPanel(sets: Portrait[]) {
  if (!sets.length) return '<p class="empty">No facial expressions yet.</p>'
  return `<div class="portrait-controls"><label>Outfit<select id="outfit">${sets.map(({ label }, index) => `<option value="${index}">${html(label)}</option>`).join('')}</select></label><label>Expression<select id="expression"></select></label></div>
<div class="portrait-grid"><figure class="work"><div class="work-image" id="neutral"></div><figcaption><strong id="neutral-label">Neutral</strong><span id="neutral-status" class="missing" role="status" hidden></span></figcaption></figure>
<figure class="work"><div class="work-image" id="expression-frame"></div><figcaption><strong id="expression-label">Selected expression</strong></figcaption></figure></div>
<p id="expression-error" class="empty" role="status" hidden></p><script id="portrait-data" type="application/json">${JSON.stringify(sets).replace(/</g, '\\u003c')}</script>`
}

function expressionCard(crop: ReturnType<typeof approvedFaceEmotes>[number], subject: string) {
  return `<figure class="work"><a class="work-image" href="${html(crop.url)}" target="_blank" rel="noopener"><img src="${html(crop.url)}" width="${crop.width}" height="${crop.height}" alt="${html(subject + ' · ' + crop.label)}" loading="lazy" decoding="async"></a><figcaption>${html(crop.label)}</figcaption></figure>`
}

const emptyEmotes = '<p class="empty">No approved face emotes yet.</p>'

function facialExpressionPanel(mounts: Mounts, universe: Universe, entry: Entry) {
  const emotes = approvedFaceEmotes(mounts.work, entry)
  if (emotes.length) return `<section class="album-group"><h2>Face emotes</h2><div class="expression-grid emote-grid">${emotes.map(crop => expressionCard(crop, entry.name)).join('')}</div></section>`
  const groups = profileCropGroups(mounts.work, universe.slug, entry)
  if (!groups.length) return undefined
  const archive = groups.map(group => `<section class="album-group"><h2>${html(group.title)}</h2>${group.outfits.map(outfit =>
    `<section class="expression-outfit" id="expressions-${outfit.outfit}"><h3>${html(outfit.label)}</h3><div class="expression-grid">${outfit.crops.map(crop => expressionCard(crop, outfit.label)).join('')}</div></section>`
  ).join('')}</section>`).join('')
  return emptyEmotes + `<details class="expression-archive"><summary>Archived outfit portraits</summary>${archive}</details>`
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
  const files = expressions ? [] : originalWorks(mounts, own, tab, approvedOnly || tab === 'combat-sprites')
  const emptyLabel = approvedOnly ? `No approved ${originalTabs[tab].toLowerCase()} yet.` : `No ${originalTabs[tab].toLowerCase()} authored yet.`
  let panel = files.length ? artGrid(files) : `<p class="empty">${html(emptyLabel)}</p>`
  if (expressions) panel = expressions
  else if (tab === 'expressions') {
    const portraits = originalPortraits(mounts, own, approvedOnly)
    if (portraits.length) panel = portraitSetsPanel(portraits) + (files.length ? artGrid(files) : '')
  }
  if (tab === 'combat-sprites') {
    const player = combatSpritePanel(mounts, { ...originalEntry(folder, collection, character), folder: originalStudy(own, tab).root })
    panel = (player || '<p class="empty">No approved sprite bundle or four-view poses yet.</p>') + spriteSourceArchive(files)
  }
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
  return frame(character.name, crumbs, headline(character.name, context) + (relationships || brief ? `<div class="album-relationships">${relationships}${brief}</div>` : '') + nav + `<section class="${tab === 'splash' ? 'splash' : 'album'}" aria-label="${originalTabs[tab]}">${panel}</section>`, u.accent, tab === 'expressions' && !expressions ? 'gallery.mjs' : tab === 'combat-sprites' ? 'combat-sprite-player.mjs' : undefined)
}

function spriteSourceArchive(files: Work[]): string {
  if (!files.length) return ''
  return `<details class="sprite-source-archive"><summary>Source studies and contact sheets · ${files.length} ${files.length === 1 ? 'file' : 'files'}</summary><p>Approved authoring references and exports. Use the sprite viewer above to inspect poses and motion.</p><ul>${files.map(file => `<li><a href="${html(file.url)}" target="_blank" rel="noopener">${html(file.label)}</a> <span>${html(file.status)}</span></li>`).join('')}</ul></details>`
}

function combatSpritePanel(mounts: Mounts, entry: Entry, base = '', offDuty = false): string {
  try {
    const primary = spriteAlbum(mounts.work, entry.folder, entry.id)
    const other = entry.offDutyFolder ? spriteAlbum(mounts.work, entry.offDutyFolder, entry.id, primary?.bundle) : null
    const distinct = primary && other
    const data = (distinct && offDuty ? other : primary ?? other) ?? staticSpriteAlbum(mounts.work, entry.folder, entry.id)
    if (!data) return ''
    const views = distinct ? `<nav class="tabs" aria-label="Combat sprite bundles">
      <a href="${base}/sprites"${offDuty ? '' : ' aria-current="page"'}>Combat</a>
      <a href="${base}/sprites?bundle=off-duty"${offDuty ? ' aria-current="page"' : ''}>Off duty</a>
    </nav>` : ''
    const { bundle } = data
    const staticPoses = bundle.kind === 'complete-character-static-sprite-album'
    const complete = bundle.kind === 'complete-character-animation-bundle'
    const loadouts = complete || staticPoses ? bundle.sets : bundle.fittings
    const options = loadouts.map((fitting, index) => '<option value="' + index + '">' + html(fitting.label) + '</option>').join('')
    const facingLabels = { S: 'South · front', W: 'West · left', N: 'North · back', E: 'East · right' }
    const directions = complete || staticPoses ? QUARTER_VIEWS.map(key => '<option value="' + key + '">' + key.replace('-', ' ').replace(/^./, c => c.toUpperCase()) + '</option>').join('')
      : FACINGS.map(key => '<option value="' + key + '">' + facingLabels[key] + '</option>').join('')
    const starter = bundle.reviewHeight
    const state = staticPoses ? 'Approved static poses' : bundle.status === 'draft' ? 'Draft bundle' : 'Approved bundle'
    const exportLinks = [...data.documents, ...Object.entries(bundle.pages).map(([id, page], i) => ({ label: `Atlas ${i + 1} · ${page.width} × ${page.height}`, url: data.urls[id]! }))]
    return views + `<section class="combat-sprite-player" aria-label="Combat sprite player" data-sprite-version="${html(bundle.version)}">
      <p class="combat-sprite-version">${state} · ${html(bundle.version)}</p>
      <p class="combat-sprite-version">${loadouts.length} ${staticPoses ? loadouts.length === 1 ? 'pose set' : 'pose sets' : loadouts.length === 1 ? 'loadout' : 'loadouts'} · ${complete || staticPoses ? 'four quarter views' : 'legacy cardinal views'}${complete ? ` · ${Object.keys(bundle.sets[0]!.clips).length} actions` : ''}</p>
      <div class="portrait-controls combat-sprite-controls">
        <label>${staticPoses ? 'Pose' : complete ? 'Loadout' : 'Fitting'}<select id="combat-sprite-fitting">${options}</select></label>
        <label>Facing<select id="combat-sprite-facing">${directions}</select></label>
        ${staticPoses ? '' : '<label>Action<select id="combat-sprite-clip"><option value="idle">Idle</option></select></label>'}
        <label>Size<select id="combat-sprite-height"><option value="${starter}">${starter} px · board</option><option value="${2 * bundle.figureHeight}">2× native</option></select></label>
        ${staticPoses ? '' : '<label>Speed<select id="combat-sprite-speed"><option value="1">1×</option><option value="0.5">½×</option><option value="0.25">¼×</option></select></label>'}
      </div>
      <div class="combat-sprite-stage">
        <canvas id="combat-sprite-canvas" role="img" aria-label="Selected combat sprite animation"></canvas>
      </div>
      ${staticPoses ? '<div class="combat-sprite-controls combat-sprite-transport"><label><input id="combat-sprite-anchors" type="checkbox"> Show foot pivot</label></div>' : `<div class="combat-sprite-controls combat-sprite-transport">
        <button type="button" id="combat-sprite-prev" disabled>Previous frame</button>
        <button type="button" id="combat-sprite-play" disabled>Play</button>
        <button type="button" id="combat-sprite-next" disabled>Next frame</button>
        <label class="combat-sprite-scrub">Frame <input id="combat-sprite-frame" type="range" min="0" max="0" value="0" disabled></label>
        <label><input id="combat-sprite-anchors" type="checkbox"> ${complete ? 'Show foot pivot' : 'Show anchors'}</label>
      </div>`}
      <p id="combat-sprite-caption"></p>
      <p id="combat-sprite-note" hidden></p>
      <p id="combat-sprite-status" role="status"></p>
      <script id="combat-sprite-data" type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
    </section><details class="sprite-source-archive"><summary>Bundle files and atlases</summary><ul>${exportLinks.map(file => `<li><a href="${html(file.url)}" target="_blank" rel="noopener">${html(file.label)}</a></li>`).join('')}</ul></details>`
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown bundle error'
    return '<p class="empty" role="status">Unable to play the selected bundle. ' + html(message) + '</p>'
  }
}

function memberPage(mounts: Mounts, u: Universe, type: ArtType, entry: Entry, tab: Tab, offDuty: boolean, board?: FranchiseGalleryBoard) {
  const springRoster = usesFarmSpringBase(mounts, u)
  const deferMedia = u.slug === 'cyberpunk' && type === 'bosses' && tab !== 'combat-sprites'
  const newFranchiseAlbum = board?.members.some(member => member.identity === entry.identity && member.album === 'franchise')
  const farmTranslation = u.slug === 'farm-life' && (newFranchiseAlbum || type === 'bosses' || isLieutenantAlbum(type))
  const cleanQuestAlbum = u.slug === 'high-fantasy' && /[/\\]franchise-cast[/\\]/.test(entry.folder)
  const label = board?.label ?? (cleanQuestAlbum ? 'Characters' : artTypePresentation(mounts, u, type).label)
  const extra = isArtCategory(tab) ? tab : undefined
  const lib = library(mounts, u, type, extra, deferMedia)
  const sections: Readonly<Record<string, string>> = type === 'characters' || farmTranslation || u.slug === 'cyberpunk' || u.slug === 'high-fantasy'
    ? { ...tabs, ...Object.fromEntries(Object.entries(categoriesFor(u.slug)).filter(([key]) => newFranchiseAlbum ? franchiseAlbumCategories.has(key) : key !== 'duo-splash' || type === 'characters').map(([key, value]) => [key, value.label])) }
    : tabs
  const labels: Readonly<Record<string, string>> = { ...sections,
    ...(u.slug === 'farm-life' ? { 'character-sprites': 'Sprites' } : {}), ...(sections['character-sprites'] ? { 'character-sprites': 'Sprites' } : {}),
    ...(sections['combat-sprites'] ? { 'combat-sprites': 'Sprites' } : {}), ...(sections['duo-splash'] ? { 'duo-splash': 'Duos' } : {}) }
  const base = board ? franchiseBoardURL(u, board, entry.identity ?? entry.id) : urlFor(u, type, entry.id)
  const nav = `<nav class="tabs" aria-label="Album sections">${Object.entries(labels).map(([value, name]) =>
    `<a href="${base}${value === 'art' ? '' : '/' + artSection(value)}"${tab === value ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>`
  const splash = tab === 'splash' || (extra && artCategories[extra].kind === 'splash')
  const subject = extra ? categoryEntry(mounts, u, type, entry, extra) : entry
  const files = tab === 'expressions' ? [] : lib.files(subject, Boolean(splash))
  const showBaseReferences = tab === 'art' && (u.slug !== 'high-fantasy' || !files.some(file => file.status === 'Approved'))
  const numbered = tab === 'art' ? files.filter(file => file.baseArtNumber !== undefined) : []
  const completeCyberpunkWardrobe = u.slug === 'cyberpunk' && cyberpunkCoreBaseArtNumbers
    .every(number => numbered.some(file => file.baseArtNumber === number))
  const baseline = tab === 'art' && u.slug === 'cyberpunk' && !springRoster ? lib.baseline(entry) : ''
  let panel = tab === 'art' ? '' : files.length ? artGrid(files, deferMedia)
    : `<p class="empty">${extra ? 'No art in this collection yet.' : 'No splash art yet.'}</p>`
  if (tab === 'combat-sprites' && u.slug === 'cyberpunk') {
    const player = combatSpritePanel(mounts, subject, base, offDuty)
    panel = (player || '<p class="empty">No approved sprite bundle or four-view poses yet.</p>') + spriteSourceArchive(files)
  }
  if (tab === 'expressions') panel = facialExpressionPanel(mounts, u, entry) ?? emptyEmotes
  if (tab === 'duo-splash') panel = duoPanel(mounts, u, entry.key)
  if (tab === 'art') {
    const reference = baseline ? `<a class="baseline-link" href="${html(baseline)}" target="_blank" rel="noopener">Open full-body baseline ${chevron}</a>` : ''
    panel = files.length ? baseArtGroups(u.slug, files).map(({ title, works }) =>
      `<section class="album-group"><h2>${title}</h2>${artGrid(works, deferMedia)}</section>`).join('') + reference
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
  const questPins = showBaseReferences && u.slug === 'high-fantasy' ? questReferencePins(mounts, entry) : []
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
  if (tab === 'art' && u.slug === 'farm-life') {
    const references = singleOutfitReviews.filter(outfit => !retiredFarmAlbumOutfit(outfit.key)).map(outfit => {
      try {
        const reference = farmSingleOutfitReference(mounts.work, outfit.key)
        return `<p class="authoring-reference"><a href="${outfitReviewURL(u, outfit, board?.id)}#${outfit.key}-reference">${outfit.label} reference · ${html(reference.variantId)}</a></p>`
      } catch { return '' }
    }).join('')
    panel = references + panel
  }
  if (showBaseReferences && (springRoster || u.slug !== 'cyberpunk' || entry.franchiseReference)) {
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
  if (u.slug === 'high-fantasy' && tab !== 'art' && tab !== 'expressions') {
    const folder = tab === 'character-sprites' ? subject.folder : join(entry.folder, 'splash-art')
    const references = albumInputReferences(mounts, folder)
    panel = (references.length ? `<p class="authoring-reference">Approved Quest base: ${references.map(ref => `<a href="${html(ref.url)}" target="_blank" rel="noopener">${html(ref.label)}</a>`).join(' · ')}</p>`
      : '<p class="authoring-reference">An approved Quest base is needed before authoring this section.</p>') + panel
  }
  const context = [entry.tierLabel ?? entry.tier, pairing(entry, type, u)].filter(Boolean).join(' · ')
  return frame(entry.name, [{ label: u.title, href: urlFor(u) }, { label, href: board ? franchiseBoardURL(u, board) : urlFor(u, type) }, { label: entry.name }],
    headline(entry.name, context) + relationships(mounts, u, entry) + nav + `<section class="${splash ? 'splash' : 'album'}" aria-label="${labels[tab]}">${panel}</section>`,
    u.accent, deferMedia && tab !== 'expressions' ? 'gallery.mjs' : tab === 'combat-sprites' ? 'combat-sprite-player.mjs' : undefined)
}

export function bossAlbumRedirect(pathname: string) {
  const match = /^\/gallery\/cyberpunk\/boss-allies(?:\/([a-z0-9][a-z0-9-]*))?\/?$/.exec(pathname)
  if (match) return '/character-art/uma-cyberpunk/human' + (match[1] ? '/' + match[1] : '')
  if (/^\/cyberpunk\/enemies\/casual\/(?:cast\/?|cast\/review\.html|approved\/review\.html)$/.test(pathname)) return '/character-art/uma-cyberpunk/human'
  return null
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
    for (const type of rankedAlbums) for (const entry of castAlbumEntries(mounts, universe, type)) {
      if (!entry.identity) continue
      const link = { href: urlFor(universe, type, entry.id), label: universe.title + ' · ' + artTypes[type].label }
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

function pajamaPairPanel(splashUrl: string, baseUrl: string) {
  const figures = ([[splashUrl, 'Approved bedroom splash'], [baseUrl, 'Approved pajama base']] as const).map(([url, label]) =>
    `<figure class="work"><a class="work-image work-image--framed" href="${html(url)}" target="_blank" rel="noopener">${cover(url, label)}</a><figcaption>${label}</figcaption></figure>`).join('')
  return `<div class="pajama-reference-grid">${figures}</div>`
}

export async function renderGalleryPage(mounts: Mounts, pathname: string, search: URLSearchParams) {
  const lineup = /^\/character-art\/uma-farm\/outfit-reviews\/tier-([1-4])\/(kimono|wedding)\/?$/.exec(pathname)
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
  const outfit = outfitReviews.find(outfit => outfit.key === review[1])
  const farm = universes.find(u => u.slug === 'farm-life')!
  if (review[1] === 'pajamas') {
    if (!farmPajamaReview(mounts.work)) return null
    return frame('Pajamas · VAR', [{ label: farm.title, href: urlFor(farm) }, { label: 'Pajamas · VAR' }],
      headline('Pajamas · VAR', 'One shared pajama reference across all Farm boards') +
      pajamaPairPanel(farmPajamaMediaPath + 'splash.png', farmPajamaMediaPath + 'base.png'), farm.accent)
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
    const source = sharedEnemySource(mounts, world.slice(4), slot.id)
    const reference = source && (franchiseReference(mounts, source.art, source.release) || franchiseReference(mounts, source.face, source.release))
    const nav = '<nav class="tabs" aria-label="Album sections">' + Object.entries(sharedEnemySections).map(([id, { label }]) =>
      '<a href="' + root + '/' + slot.id + '/' + id + '"' + (id === selected ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') + '</nav>'
    const works = sharedEnemyArt(mounts, world, slot.id, selected)
    const sourceView = source && selected === 'base-art' ? '<section class="album-group"><h2>Ranker source reference</h2><p>' +
      html(source.name) + '</p>' + (reference ? artGrid([{ label: source.name, url: reference, status: 'Published' }]) : '') + '</section>' : ''
    const name = slot.variant + ' · ' + rank(slot)
    return frame(name, [...crumbs, { label: name }], headline(name, context(slot)) + nav + sourceView +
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
  if (pathname === '/gallery/franchise-tiers' || pathname === '/gallery/franchise-tiers/') {
    let plan: unknown
    try { plan = galleryDocument(join(platformContent, 'authoring/ranker/plan.json')) } catch { /* The Ranker mirror is optional. */ }
    return franchiseTierPage(mounts, plan, search.get('board'), search.get('roster') === 'dlc')
  }
  pathname = bossAlbumRedirect(pathname) ?? pathname
  if (pathname === '/' || pathname === '/index.html' || /^\/character-art\/?$/.test(pathname)) return homePage(mounts)
  if (pathname === '/enemy-art' || pathname === '/enemy-art/') {
    const list = universes.map(u =>
      tile({ label: u.title, detail: 'Enemy Art', to: '/enemy-art/' + worldSlug(u), accent: u.accent, image: '' }))
    return frame('Enemy Art', [], headline('Enemy Art') + '<div class="tiles">' + list.join('') + '</div>')
  }
  const enemy = /^\/enemy-art\/(uma-farm|uma-cyberpunk|uma-quest)(?:\/([a-z0-9.\-]+))?(?:\/(base-art|expressions|splash-art|sprites))?\/?$/.exec(pathname)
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
  if (list === 'originals') return originalPage(mounts, universe, parts.slice(4), search)
  if (extra !== undefined && (!current || !id || parts.length !== 6)) return null
  if (!list) return universePage(mounts, universe)
  if (list === 'duos' && universe.slug === 'farm-life') return duoListPage(mounts, universe, id)
  {
    const dlc = current && search.get('roster') === 'dlc'
    const includeAllDlc = current && (Boolean(id) || dlc)
    const board = franchiseGalleryBoards(mounts, universe, includeAllDlc).find(item => item.id === (list === 'characters' ? 'uma' : list))
    if (board && !id) return franchiseBoardPage(mounts, universe, board, dlc)
    const member = board?.members.find(entry => entry.identity === id || entry.id === id)
    if (board && member) {
      const view = nativeSection(universe, extra ?? search.get('view') ?? 'art')
      const type = member.album === 'franchise' ? 'characters' : member.album
      const category = isArtCategory(view) && supportsCategory(universe.slug, view) &&
        (member.album === 'franchise' ? franchiseAlbumCategories.has(view) : view !== 'duo-splash' || type === 'characters')
        ? view : undefined
      const tab = category ?? (view === 'expressions' || view === 'splash' ? view : 'art')
      return memberPage(mounts, universe, type, member, tab, search.get('bundle') === 'off-duty', board)
    }
  }
  const available = categories(mounts, universe)
  const legacyType = universe.slug === 'farm-life' && list === 'human-umas' ? 'bosses'
    : universe.slug === 'cyberpunk' && list === 'boss-allies' ? 'bosses' : list
  const type = current ? artRoles.find(role => role.slug === list)?.type ?? (list === 'lieutenants' ? 'lieutenants' : undefined)
    : legacyType === 'lieutenants' && available.some(isLieutenantAlbum) ? 'lieutenants' : available.find(key => key === legacyType)
  if (!type) return null
  const roster = entries(mounts, universe, type)
  if (!id) return listPage(mounts, universe, type, visibleLegacyEntries(universe, roster))
  const character = roster.find((item) => item.id === id)
  if (!character) return null
  const view = nativeSection(universe, extra ?? search.get('view') ?? 'art')
  const categoryView = isArtCategory(view) && (view !== 'duo-splash' || type === 'characters') && supportsCategory(universe.slug, view) ? view : undefined
  const tab = categoryView ?? (view === 'expressions' || view === 'splash' ? view : 'art')
  return memberPage(mounts, universe, type, character, tab, search.get('bundle') === 'off-duty')
}
