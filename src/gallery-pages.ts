import { enemyArtSummary } from './enemy-art-summary.js'
import { artRoleOf, artRoles, artSection, nativeSection, worldSlug } from './art-layout.js'
import { isLieutenantAlbum, lieutenantAlbums } from './ranker-album-data.js'
import { join } from 'node:path'
import { relative } from 'node:path'
import { artTypes, artTypePresentation, albumInputReferences, farmAuthoringReferences, farmTranslationBaseline, categories, categoryEntry, entries, library, universes, type ArtType, type Entry, type Mounts, type Universe, type Work, type Portrait } from './gallery-data.js'
import { artCategories, categoriesFor, isArtCategory, supportsCategory, type ArtCategory } from './art-categories.js'
import { FACINGS, spriteAlbum } from './combat-sprites.js'
import { QUARTER_VIEWS } from './complete-combat-sprites.js'
import { staticSpriteAlbum } from './static-combat-sprites.js'
import { duoLibrary } from './gallery-duos.js'
import type { DuoMember } from './duos.js'
import { originalCharacterFolder, originalCollections, originalEntry, originalPortraits, originalStudy, originalTabs, originalWorks, type OriginalTab } from './original-casts.js'

const html = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
const urlFor = (universe: Universe, type?: ArtType, id?: string) =>
  '/character-art/' + [worldSlug(universe), type ? artRoleOf(type)?.slug ?? type : undefined, id]
    .filter(Boolean).map(part => encodeURIComponent(part!)).join('/')
const cover = (url: string, name: string, alternatives?: Pick<Work, 'url' | 'status'>[]) => url
  ? `<img src="${html(url)}" alt="${html(name)}" loading="lazy" decoding="async"${alternatives ? ` data-cover-alternatives="${html(JSON.stringify(alternatives.map(({ url, status }) => ({ url, status }))))}"` : ''}>`
  : '<span class="missing">No image yet</span>'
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
    const link = entry.relationships?.find(link => link.label === (type === 'characters' ? 'Human' : 'Uma'))
    return link ? `${link.label} · ${link.name}` : ''
  }
  if (!entry.opponent) return ''
  return (type === 'bosses' ? 'Paired with ' : 'Opposes ') + entry.opponent
}

function relationships(universe: Universe, entry: Entry) {
  if (!entry.relationships?.length) return ''
  return `<nav class="cast-relations" aria-label="Related cast">${entry.relationships.map(link =>
    `<a href="${urlFor(universe, link.type, link.id)}"><span>${html(link.label)}</span> ${html(link.name)}</a>`).join('')}</nav>`
}

export function homePage(mounts: Mounts) {
  const tiles = universes.map((u) => {
    const roster = entries(mounts, u, 'characters')
    const lib = library(mounts, u, 'characters')
    const first = roster.find(entry => entry.tier !== 'Unranked')
    return tile({ label: u.title, detail: `${roster.filter(entry => entry.tier !== 'Unranked').length} characters`, to: urlFor(u), accent: u.accent,
      image: first ? lib.cover(first)?.url ?? (lib.approvedWardrobeOnly && !first.rankerReference ? '' : lib.baseline(first)) : '' })
  })
  return frame('Character Art', [], headline('Character Art') + `<div class="tiles">${tiles.join('')}</div>`)
}

function universePage(mounts: Mounts, u: Universe) {
  const tiles = artRoles.map(({ type: kind }) => {
    const people = entries(mounts, u, kind).filter(entry => entry.tier !== 'Unranked')
    const lib = library(mounts, u, kind)
    const first = people[0]
    return tile({ label: artRoleOf(kind)!.label, detail: `${people.length} in the cast`, to: urlFor(u, kind), accent: u.accent,
      image: first ? lib.cover(first)?.url ?? (lib.approvedWardrobeOnly && !first.rankerReference ? '' : lib.baseline(first)) : '' })
  })
  if (u.slug === 'farm-life') {
    const duos = duoLibrary(mounts, u), first = duos.members[0]
    tiles.push(tile({ label: 'Duos', detail: `${duos.members.length} characters · ${duos.roster?.pairs.length ?? 0} shared pairs`, to: urlFor(u) + '/duos', accent: u.accent, image: first ? duos.profile(first) : '' }))
  }
  for (const { folder, collection } of originalCollections(mounts.work, u.slug)) {
    let first: Work | undefined
    for (const character of collection.characters.filter(character => !character.archived)) {
      first = originalWorks(mounts, originalCharacterFolder(folder, character), 'art', true)[0]
      if (first) break
    }
    tiles.push(tile({ label: collection.title, detail: [collection.subtitle, `${collection.characters.length} original characters`].filter(Boolean).join(' · '), to: urlFor(u) + '/originals/' + collection.id, accent: u.accent, image: first?.url ?? '' }))
  }
  return frame(u.title, [{ label: u.title }], headline(u.title) + `<div class="tiles">${tiles.join('')}</div>`, u.accent)
}

function listPage(mounts: Mounts, u: Universe, type: ArtType, roster: Entry[]) {
  const lib = library(mounts, u, type)
  const deferredCovers = u.slug === 'cyberpunk' && type === 'bosses'
  const ranked = roster.filter(item => item.tier !== 'Unranked'), unranked = roster.filter(item => item.tier === 'Unranked')
  const tiers = [...new Set(ranked.map(entry => entry.tier))]
  const cards = (people: Entry[]) => people.map(item => {
    const candidates = deferredCovers ? lib.coverCandidates(item) : undefined
    const first = candidates ? candidates[0] : lib.cover(item)
    const image = first?.url ?? (lib.approvedWardrobeOnly && !item.rankerReference ? '' : lib.baseline(item))
    const paired = pairing(item, type, u)
    return `<a class="entry" href="${urlFor(u, type, item.id)}" data-entry data-search="${html([item.name, item.opponent ?? '', item.tier].join(' '))}"><div class="entry-image">${cover(image, '', candidates?.slice(1))}</div><div class="entry-text"><strong>${html(item.name)}</strong>${paired ? `<span>${html(paired)}</span>` : ''}<span data-cover-status>${first?.status ?? (image ? 'Baseline' : 'No image yet')}</span></div></a>`
  }).join('')
  const sections = tiers.map(tier => `<section class="tier" data-tier><h2>${html(tier || 'Cast')}</h2><div class="cast-grid">${cards(ranked.filter(item => item.tier === tier))}</div></section>`).join('')
  const archive = unranked.length ? `<details class="tier unranked" data-tier><summary>Unranked (${unranked.length})</summary><div class="cast-grid">${cards(unranked)}</div></details>` : ''
  const { label, singular } = artTypePresentation(mounts, u, type)
  const search = roster.length ? `<div class="list-tools"><label for="search">Find a ${singular.toLowerCase()}</label><input id="search" type="search" autocomplete="off"><span id="search-count" role="status">${ranked.length} ranked</span></div>` : ''
  const heading = label
  return frame(heading, [{ label: u.title, href: urlFor(u) }, { label }], headline(heading, u.slug === 'cyberpunk' && isLieutenantAlbum(type) ? `${lieutenantAlbums[type].duty} · ${ranked.length} in the cast` : `${ranked.length} in the cast`) +
    search + (sections || archive ? sections + archive : '<p class="empty">No cast entries yet.</p>') + '<p class="empty" id="no-results" hidden>No matching entries.</p>',
    u.accent, 'gallery.mjs')
}

const tabs = { art: 'Base Art', expressions: 'Expressions', splash: 'Splash Art' } as const
type Tab = keyof typeof tabs | ArtCategory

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
<div class="portrait-grid"><figure class="work"><div class="work-image"><img id="neutral" alt="Neutral expression" src="${html(sets[0]!.base)}" hidden><span id="neutral-status" class="missing" role="status">Loading neutral portrait…</span></div><figcaption><strong>Neutral</strong></figcaption></figure>
<figure class="work"><div class="work-image"><img id="expression-image" alt="Selected expression" hidden><canvas id="expression-canvas" role="img" aria-label="Selected expression" hidden></canvas></div><figcaption><strong id="expression-label">Selected expression</strong></figcaption></figure></div>
<p id="expression-error" class="empty" role="status" hidden></p><script id="portrait-data" type="application/json">${JSON.stringify(sets).replace(/</g, '\\u003c')}</script>`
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
  const files = originalWorks(mounts, own, tab, approvedOnly || tab === 'combat-sprites')
  const emptyLabel = approvedOnly ? `No approved ${originalTabs[tab].toLowerCase()} yet.` : `No ${originalTabs[tab].toLowerCase()} authored yet.`
  let panel = files.length ? artGrid(files) : `<p class="empty">${html(emptyLabel)}</p>`
  if (tab === 'expressions') {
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
  return frame(character.name, crumbs, headline(character.name, context) + (relationships || brief ? `<div class="album-relationships">${relationships}${brief}</div>` : '') + nav + `<section class="${tab === 'splash' ? 'splash' : 'album'}" aria-label="${originalTabs[tab]}">${panel}</section>`, u.accent, tab === 'expressions' ? 'gallery.mjs' : tab === 'combat-sprites' ? 'combat-sprite-player.mjs' : undefined)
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
      <a href="${base}?view=combat-sprites"${offDuty ? '' : ' aria-current="page"'}>Combat</a>
      <a href="${base}?view=combat-sprites&amp;bundle=off-duty"${offDuty ? ' aria-current="page"' : ''}>Off duty</a>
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

function memberPage(mounts: Mounts, u: Universe, type: ArtType, entry: Entry, tab: Tab, offDuty: boolean) {
  const deferMedia = u.slug === 'cyberpunk' && type === 'bosses' && tab !== 'combat-sprites'
  const farmTranslation = u.slug === 'farm-life' && (type === 'bosses' || isLieutenantAlbum(type))
  const label = artTypePresentation(mounts, u, type).label
  const extra = isArtCategory(tab) ? tab : undefined
  const lib = library(mounts, u, type, extra, deferMedia)
  const sections: Readonly<Record<string, string>> = type === 'characters' || farmTranslation || u.slug === 'cyberpunk' || u.slug === 'high-fantasy'
    ? { ...tabs, ...Object.fromEntries(Object.entries(categoriesFor(u.slug)).filter(([key]) => key !== 'duo-splash' || type === 'characters').map(([key, value]) => [key, value.label])) }
    : tabs
  const labels: Readonly<Record<string, string>> = { ...sections,
    ...(u.slug === 'farm-life' ? { 'character-sprites': 'Sprites' } : {}), ...(sections['character-sprites'] ? { 'character-sprites': 'Sprites' } : {}),
    ...(sections['combat-sprites'] ? { 'combat-sprites': 'Sprites' } : {}), ...(sections['duo-splash'] ? { 'duo-splash': 'Duos' } : {}) }
  const base = urlFor(u, type, entry.id)
  const nav = `<nav class="tabs" aria-label="Album sections">${Object.entries(labels).map(([value, name]) =>
    `<a href="${base}${value === 'art' ? '' : '/' + artSection(value)}"${tab === value ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>`
  const splash = tab === 'splash' || (extra && artCategories[extra].kind === 'splash')
  const subject = extra ? categoryEntry(mounts, u, type, entry, extra) : entry
  const files = tab === 'expressions' ? [] : lib.files(subject, Boolean(splash))
  const baseline = tab === 'art' ? lib.baseline(entry) : ''
  const groups = ['Shared', 'Combat', 'Off duty'] as const
  let panel = files.length ? files.some(file => file.group)
    ? groups.map(group => {
      const works = files.filter(file => file.group === group)
      return works.length ? `<section class="album-group"><h2>${group}</h2>${artGrid(works, deferMedia)}</section>` : ''
    }).join('') : artGrid(files, deferMedia) : `<p class="empty">${extra ? 'No art in this collection yet.' : 'No splash art yet.'}</p>`
  if (tab === 'combat-sprites' && u.slug === 'cyberpunk') {
    const player = combatSpritePanel(mounts, subject, base, offDuty)
    panel = (player || '<p class="empty">No approved sprite bundle or four-view poses yet.</p>') + spriteSourceArchive(files)
  }
  if (tab === 'expressions') panel = portraitSetsPanel(lib.portraits(entry))
  if (tab === 'duo-splash') panel = duoPanel(mounts, u, entry.key)
  if (tab === 'art') {
    const reference = baseline ? `<a class="baseline-link" href="${html(baseline)}" target="_blank" rel="noopener">Open full-body baseline ${chevron}</a>` : ''
    panel = files.length ? panel + reference : lib.approvedWardrobeOnly && !entry.rankerReference
      ? '<p class="empty">No approved looks yet.</p>' + reference : baseline
      ? `<figure class="work single"><a class="work-image" href="${html(baseline)}" target="_blank" rel="noopener">${cover(baseline, entry.name + ' baseline')}</a><figcaption><strong>Full-body baseline</strong></figcaption></figure>`
      : '<p class="empty">No character art yet.</p>'
  }
  if (farmTranslation && tab !== 'art') {
    const base = farmTranslationBaseline(mounts, entry)
    panel = (base
      ? `<p class="authoring-reference">Approved Farm baseline · <a href="${html(base)}" target="_blank" rel="noopener">Open baseline</a></p>`
      : '<p class="authoring-reference">Approve a Farm baseline in Base Art to start this section.</p>') + panel
  } else if (u.slug === 'farm-life') {
    const hasApprovedBaseline = tab === 'art' && files.some(file => file.baseline && file.status === 'Approved')
    const refs = farmAuthoringReferences(mounts, entry, type === 'bosses')
    const figures = refs.map(ref => `<figure class="work"><a class="work-image" href="${html(ref.url)}" target="_blank" rel="noopener">${cover(ref.url, ref.label)}</a><figcaption><strong>${html(ref.label)}</strong></figcaption></figure>`).join('')
    const references = figures ? `<section class="album-group"><h2>Authoring references</h2><div class="work-grid">${figures}</div></section>` : ''
    if (tab === 'art' && (refs.length || (farmTranslation && hasApprovedBaseline))) {
      panel = (files.length ? artGrid(files) : '<p class="empty">No Farm studies yet.</p>') + (hasApprovedBaseline ? '' : references)
    } else if (refs.length) {
      panel = `<p class="authoring-reference">Authoring references · ${refs.map(ref => `<a href="${html(ref.url)}" target="_blank" rel="noopener">${html(ref.label)}</a>`).join(' · ')}</p>` + panel
    }
  }
  if (u.slug === 'high-fantasy' && tab !== 'art') {
    const folder = tab === 'character-sprites' ? subject.folder : join(entry.folder, tab === 'expressions' ? 'dialogue-portraits' : 'splash-art')
    const references = albumInputReferences(mounts, folder)
    panel = (references.length ? `<p class="authoring-reference">Approved Quest base: ${references.map(ref => `<a href="${html(ref.url)}" target="_blank" rel="noopener">${html(ref.label)}</a>`).join(' · ')}</p>`
      : '<p class="authoring-reference">An approved Quest base is needed before authoring this section.</p>') + panel
  }
  const context = [entry.tier, pairing(entry, type, u)].filter(Boolean).join(' · ')
  return frame(entry.name, [{ label: u.title, href: urlFor(u) }, { label, href: urlFor(u, type) }, { label: entry.name }],
    headline(entry.name, context) + relationships(u, entry) + nav + `<section class="${splash ? 'splash' : 'album'}" aria-label="${labels[tab]}">${panel}</section>`,
    u.accent, tab === 'expressions' || deferMedia ? 'gallery.mjs' : tab === 'combat-sprites' ? 'combat-sprite-player.mjs' : undefined)
}

export function bossAlbumRedirect(pathname: string) {
  const match = /^\/gallery\/cyberpunk\/boss-allies(?:\/([a-z0-9][a-z0-9-]*))?\/?$/.exec(pathname)
  if (match) return '/gallery/cyberpunk/bosses' + (match[1] ? '/' + match[1] : '')
  if (/^\/cyberpunk\/enemies\/casual\/(?:cast\/?|cast\/review\.html|approved\/review\.html)$/.test(pathname)) return '/gallery/cyberpunk/bosses'
  return null
}

export function galleryPage(mounts: Mounts, pathname: string, search: URLSearchParams) {
  pathname = bossAlbumRedirect(pathname) ?? pathname
  if (pathname === '/' || pathname === '/index.html' || /^\/character-art\/?$/.test(pathname)) return homePage(mounts)
  if (pathname === '/enemy-art' || pathname === '/enemy-art/') {
    const list = universes.filter(u => u.slug !== 'farm-life').map(u =>
      tile({ label: u.title, detail: 'Enemy Art', to: '/enemy-art/' + worldSlug(u), accent: u.accent, image: '' }))
    return frame('Enemy Art', [], headline('Enemy Art') + '<div class="tiles">' + list.join('') + '</div>')
  }
  const enemy = /^\/enemy-art\/(uma-cyberpunk|uma-quest)(?:\/(base-art|expressions|splash-art|sprites))?\/?$/.exec(pathname)
  if (enemy) {
    const u = universes.find(u => worldSlug(u) === enemy[1])!
    const board = enemyArtSummary(u.slug)
    const enemyTabs = [
      ['base-art', 'Base Art'], ['expressions', 'Expressions'], ['splash-art', 'Splash Art'], ['sprites', 'Sprites'],
    ] as const
    const selected = enemy[2] ?? 'base-art'
    const nav = '<nav class="tabs" aria-label="Album sections">' + enemyTabs.map(([id, label]) =>
      `<a href="/enemy-art/${worldSlug(u)}/${id}"${id === selected ? ' aria-current="page"' : ''}>${label}</a>`).join('') + '</nav>'

    return frame(u.title + ' Enemy Art', [{ label: 'Enemy Art', href: '/enemy-art' }, { label: u.title }],
      headline(u.title + ' Enemy Art') + nav + (board === null
        ? '<p class="empty">Sync the Ranker enemy board to see its placements.</p>'
        : `<p class="empty">${board === 0 ? 'No enemies have been placed on this Ranker board yet.' : `${board} ranked enemies`}</p>`),
      u.accent)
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
  const available = categories(mounts, universe)
  const legacyType = universe.slug === 'farm-life' && list === 'human-umas' ? 'bosses'
    : universe.slug === 'cyberpunk' && list === 'boss-allies' ? 'bosses' : list
  const type = current ? artRoles.find(role => role.slug === list)?.type ?? (list === 'lieutenants' ? 'lieutenants' : undefined)
    : legacyType === 'lieutenants' && available.some(isLieutenantAlbum) ? 'lieutenants' : available.find(key => key === legacyType)
  if (!type) return null
  const roster = entries(mounts, universe, type)
  if (!id) return listPage(mounts, universe, type, roster)
  const character = roster.find((item) => item.id === id)
  if (!character) return null
  const view = nativeSection(universe, extra ?? search.get('view') ?? 'art')
  const categoryView = isArtCategory(view) && (view !== 'duo-splash' || type === 'characters') && supportsCategory(universe.slug, view) ? view : undefined
  const tab = categoryView ?? (view === 'expressions' || view === 'splash' ? view : 'art')
  return memberPage(mounts, universe, type, character, tab, search.get('bundle') === 'off-duty')
}
