// The album builders on invented collections: invented riders, words and file names, no pictures. Each page's
// words come from its album.json, a rebuilt page keeps its flag block, and nothing but the pages is written.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Script } from 'node:vm'
import { afterEach, describe, expect, it } from 'vitest'
import { renderCharacterAlbum } from './character-album.mjs'
import { fill, jsList, keepFlags, exists } from './lib.mjs'
import { renderUniverseAlbums } from './universe-album.mjs'
import { renderSplashContent } from './splash.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const folders = []
const temp = () => { const d = mkdtempSync(join(tmpdir(), 'albums-test-')); folders.push(d); return d }
afterEach(() => { for (const d of folders.splice(0)) rmSync(d, { recursive: true, force: true }) })
const put = (file, value) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)) }
const APPROVED = { status: 'approved', by: 'owner', on: '2026-01-02', imageSha256: 'a'.repeat(64) }
const FLAGS = '<!-- publication flags: written by pnpm art:push and pnpm art:status; keep this block --><script src="publication.js"></script><!-- /publication flags -->'

/** An invented universe: two riders' looks, their dialogue portraits, splash scenes for both, and a third rider's own album. */
function universe() {
  const base = temp(), u = join(base, 'sky-city')
  const looks = ['rider-one', 'rider-two'].flatMap((k, i) => ['street', 'pilot'].map((o) => ({ id: `${k}-${o}`, character: i ? 'Rider Two' : 'Rider One', outfit: o, image: `${k}/${o}.png`, prompt: `${k}/prompts/${o}.txt` })))
  put(join(u, 'approved/manifest.json'), { revision: 1, assets: looks })
  put(join(u, 'approved/album.json'), {
    title: 'Sky City Looks', characters: ['Rider One', 'Rider Two'], titles: { pilot: 'Flight suit' },
    header: '<div class="eyebrow">Invented</div><h1>Sky City Album</h1><p>{perCharacter} looks each.</p>',
    footer: '<footer>Invented footer · {total} pictures</footer>',
  })
  put(join(u, 'approved/review.html'), `<html><body>old${FLAGS}</body></html>`)
  const asset = (k, o) => ({ character: k, name: k, outfit: o, base: `bases/${k}-${o}.png`, sourceImage: `../approved/${k}/${o}.png`, position: { x: 4, y: 5 }, width: 40, height: 50, neutralOwnerApproved: true,
    outputs: [{ expression: 'happy', image: `composites/${k}-${o}-happy.png`, mask: `masks/${k}-happy.png`, ownerApproved: true, reviewStatus: 'Approved' }] })
  put(join(u, 'dialogue-portraits/manifest.json'), {
    characterNames: { 'rider-one': 'Rider One' }, outfits: ['street', 'pilot'], expressions: ['neutral', 'happy'],
    assets: [asset('rider-one', 'street'), asset('rider-one', 'pilot')], faces: [{ character: 'rider-one', expression: 'happy', file: 'faces/rider-one-happy.png', prompt: 'prompts/happy.txt', width: 10 }],
  })
  put(join(u, 'dialogue-portraits/album.json'), { page: { title: 'Sky City · Portraits', heading: 'Sky City Album' }, viewer: { intro: '<strong>{states} states</strong> · {outfits} outfits', defaults: { character: 'rider-one', outfit: 'pilot', expression: 'happy', reference: 'street' }, referenceOutfit: 'street', boardDir: 'sheets/' } })
  put(join(u, 'dialogue-portraits/review.html'), `<html><body>old${FLAGS}</body></html>`)
  const scene = (character, id, order) => ({ id, order, character, title: `Scene ${id}`, expressionLabel: 'Happy', image: `images/${id}.png`, prompt: `prompts/${id}.txt`, record: `records/${id}.json`, width: 160, height: 90, sha256: 'a'.repeat(64), approval: APPROVED })
  put(join(u, 'splash-art/manifest.json'), { assets: [scene('Rider One', 'meeting', 1), scene('Rider Two', 'beach', 1)] })
  put(join(u, 'splash-art/album.json'), { intro: 'Invented scenes.', expectedCount: 2, pageTitle: 'Sky City Scenes', heading: 'Sky City · Scenes', backLink: '← Back' })
  // The third rider's own album.
  const v = join(u, 'characters/rider-three/v002')
  put(join(u, 'characters/rider-three/active-study.json'), { activeVersion: 'v002', ownerApproved: true })
  put(join(v, 'manifest.json'), {
    characterNames: { 'rider-three': 'Rider Three' }, outfits: ['street', 'gala'], expressions: ['neutral', 'happy', 'sad'],
    assets: [asset('rider-three', 'street'), asset('rider-three', 'gala')],
    faces: [{ character: 'rider-three', expression: 'happy', file: 'faces/happy.png', mask: 'masks/happy.png', prompt: 'prompts/happy.txt', width: 10 }],
    fullBodyAssets: [{ outfit: 'street', image: 'street.png', prompt: 'street.txt', ownerApproved: true, sourceVersion: 'v001' }, { outfit: 'gala', image: 'gala.png', prompt: 'gala.txt', ownerApproved: true, sourceVersion: 'v002' }],
  })
  put(join(v, 'verification.json'), { states: 6, priorFilesUnchanged: 41 })
  put(join(v, 'album.json'), {
    title: 'Rider Three · album', eyebrow: 'Invented review', heading: 'Rider Three', intro: 'An invented album.', summary: ['{fullBody} outfits', '{verification.states} portraits'],
    links: '<a href="manifest.json">Manifest</a>', outfitsNote: 'Every outfit.', leadOutfit: 'gala', approvedVersions: ['v002'], approvedOutfits: ['gala'],
    defaults: { outfit: 'street', expression: 'neutral', reference: 'neutral', referenceExpression: 'happy' }, referenceOutfit: 'street',
    pairs: [['pair-mood', 'Happy / Sad', 'happy', 'sad']], overviewsIntro: 'Sheets.', overviews: [['wardrobe', 'All outfits']], footer: '<footer>{verification.priorFilesUnchanged} files kept</footer>',
  })
  return { base, u, v }
}

describe('the universe albums', () => {

  it('uses scene order and short IDs for splash cards while preserving technical IDs and approvals', async () => {
    const { u } = universe(), file = join(u, 'splash-art/manifest.json')
    const manifest = JSON.parse(readFileSync(file, 'utf8'))
    const meeting = { ...manifest.assets[0], id: 'arrival-neutral', shortId: 'S01', order: 1, title: 'Arrival' }
    const tender = { ...meeting, id: 'room-tender', shortId: 'S03', order: 3, title: 'Room', expressionLabel: 'Tender' }
    const neutral = { ...meeting, id: 'room-neutral', shortId: 'S02', order: 2, title: 'Room', expressionLabel: 'Neutral' }
    put(file, { assets: [tender, meeting, neutral] })
    put(join(u, 'splash-art/album.json'), { expectedCount: 3 })
    const pages = await renderUniverseAlbums(u)
    for (const page of [pages[0], pages[2]]) {
      expect([...page.html.matchAll(/data-splash-id="([^"]+)"/g)].map(match => match[1])).toEqual(['arrival-neutral', 'room-neutral', 'room-tender'])
      expect(page.html).toContain('<strong>S01 · Arrival</strong>')
      expect(page.html).toContain('<strong>S02 · Room</strong>')
      expect(page.html).toContain('<strong>S03 · Room</strong>')
      expect(page.html).toContain('<span class="badge">Approved</span>')
    }
  })


  it('builds the approved album from its manifest and album.json, with the portraits and the scenes as tabs', async () => {
    const { u } = universe()
    const pages = await renderUniverseAlbums(u)
    expect(pages.map((p) => p.file.slice(u.length + 1).split('\\').join('/'))).toEqual(['approved/review.html', 'dialogue-portraits/review.html', 'splash-art/review.html'])
    const album = pages[0].html
    expect(album).toContain('<title>Sky City Looks</title>')
    expect(album).toContain('<p>2 looks each.</p>')
    expect(album).toContain('<footer>Invented footer · 4 pictures</footer>')
    expect(album).toContain('<strong>Flight suit</strong>')
    expect(album).toContain('Outfits · 4</button><button type="button" id="gallery-dialogue" role="tab" aria-selected="false">Dialogue Portraits · 4</button>')
    expect(album).toContain('Splash Art · 2</button>')
    // Two characters' scenes: a heading for each.
    expect(album).toContain('<h2 id="splash-character-1">Rider One</h2>')
    expect(album).toContain('<h2 id="splash-character-2">Rider Two</h2>')
    // The flag block the publish tool wrote is kept, once.
    expect(album.split(FLAGS).length - 1).toBe(1)
    expect(pages.every((p) => p.changed)).toBe(true)
  })

  it('gives the portraits page its words and keeps its flag block, and the scenes page its own', async () => {
    const { u } = universe()
    const [, portraits, scenes] = await renderUniverseAlbums(u)
    expect(portraits.html).toContain('<title>Sky City · Portraits</title>')
    expect(portraits.html).toContain('<strong>4 states</strong> · 2 outfits')
    expect(portraits.html).toContain("el('dlg-outfit').value='pilot'")
    expect(portraits.html).toContain("a.outfit==='street'")
    expect(portraits.html).toContain("data.prefix+'sheets/'+character")
    expect(portraits.html).toContain('width:(10/40*100)')
    expect(portraits.html.endsWith(`${FLAGS}</body></html>`)).toBe(true)
    expect(scenes.html).toContain('<title>Sky City Scenes</title>')
    expect(scenes.html).toContain('<a href="../approved/review.html#splash">← Back</a><h1>Sky City · Scenes</h1>')
  })

  it('counts recorded base reviews instead of all expressions times all outfits', async () => {
    const { u } = universe(), file = join(u, 'dialogue-portraits/manifest.json')
    const manifest = JSON.parse(readFileSync(file, 'utf8'))
    manifest.assets[0].outputs = []
    manifest.expressions.push('tender')
    put(file, manifest)
    const pages = await renderUniverseAlbums(u)
    expect(pages[1].html).toContain('<strong>3 states</strong> · 2 outfits')
    for (const [, script] of pages[1].html.matchAll(/<script>([\s\S]*?)<\/script>/g)) expect(() => new Script(script)).not.toThrow()
  })

  it('applies the same Farm splash selection from the canonical roster', async () => {
    const dir = join(temp(), 'uma-farm/roster/splash-art')
    const scene = id => ({ id, order: 1, title: id, character: 'Rider One', expression: 'neutral', image: `${id}.png`, sha256: 'a'.repeat(64), approval: APPROVED })
    put(join(dir, 'manifest.json'), { assets: [scene('arrival'), scene('pajamas-window')] })
    const page = await renderSplashContent({ dir, text: { expectedCount: 1 } })
    expect(page.count).toBe(1)
    expect(page.markup).toContain('data-splash-id="arrival"')
    expect(page.markup).not.toContain('pajamas-window')
  })

  it('refuses a scene count album.json doesn’t expect', async () => {
    const { u } = universe()
    put(join(u, 'splash-art/album.json'), { expectedCount: 3 })
    await expect(renderUniverseAlbums(u)).rejects.toThrow(/expects 3 scenes/)
  })

  it('counts recorded base reviews instead of all expressions times all outfits', async () => {
    const { u } = universe(), file = join(u, 'dialogue-portraits/manifest.json')
    const manifest = JSON.parse(readFileSync(file, 'utf8'))
    manifest.assets[0].outputs = []
    manifest.expressions.push('tender')
    put(file, manifest)
    const pages = await renderUniverseAlbums(u)
    expect(pages[1].html).toContain('<strong>3 states</strong> · 2 outfits')
    for (const [, script] of pages[1].html.matchAll(/<script>([\s\S]*?)<\/script>/g)) expect(() => new Script(script)).not.toThrow()
  })
})

describe('a character’s own album', () => {
  it('keeps wardrobe looks visible when only some have dialogue portraits', async () => {
    const { v } = universe()
    const manifest = JSON.parse(readFileSync(join(v, 'manifest.json'), 'utf8'))
    manifest.assets = manifest.assets.filter(asset => asset.outfit === 'gala')
    put(join(v, 'manifest.json'), manifest)
    const config = JSON.parse(readFileSync(join(v, 'album.json'), 'utf8'))
    put(join(v, 'album.json'), { ...config, defaults: { outfit: 'street', reference: 'street' }, referenceOutfit: 'street' })
    const { html } = await renderCharacterAlbum(v)
    expect(html).toContain('id="look-street"')
    expect(html).not.toContain('data-outfit="street"')
    expect(html).toContain('<select id="outfit"><option value="gala" selected>Gala</option></select>')
    expect(html).toContain("el('reference').value='gala'")
  })

  it('adds only her approved scenes from a shared collection, with working legacy record paths and hash navigation', async () => {
    const { u, v } = universe()
    const config = JSON.parse(readFileSync(join(v, 'album.json'), 'utf8'))
    put(join(v, 'album.json'), { ...config, splashArt: { dir: '../../../splash-art', text: { expectedCount: 1, intro: 'Her approved scenes.' } } })
    const manifest = JSON.parse(readFileSync(join(u, 'splash-art/manifest.json'), 'utf8'))
    manifest.assets.push({ ...manifest.assets[0], character: 'Rider Three', id: 'arrival', image: 'images/arrival.png',
      record: undefined, generation: 'records/arrival.json', expression: 'happy', expressionLabel: undefined })
    put(join(u, 'splash-art/manifest.json'), manifest)
    put(join(v, 'review.html'), `<html><body>old${FLAGS}</body></html>`)
    const { html } = await renderCharacterAlbum(v)
    expect(html).toContain('Splash Art · 1</button>')
    expect(html).toContain('<section class="panel" id="panel-splash" hidden>')
    expect(html.match(/data-splash-id=/g)).toHaveLength(1)
    expect(html).toContain('data-splash-id="arrival"')
    expect(html).not.toContain('data-splash-id="meeting"')
    expect(html).not.toContain('data-splash-id="beach"')
    expect(html).toContain('href="../../../splash-art/records/arrival.json"')
    expect(html).toContain('src="../../../splash-art/images/arrival.png"')
    expect(html).toContain('<p class="splash-expression">Happy</p>')
    expect(html).toContain("openTab(['outfits','dialogue','overviews','splash'].includes(location.hash.slice(1))")
    expect(html.split(FLAGS).length - 1).toBe(1)
    for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) expect(() => new Script(script)).not.toThrow()
    manifest.assets.at(-1).approval = { ...APPROVED, imageSha256: 'b'.repeat(64) }
    put(join(u, 'splash-art/manifest.json'), manifest)
    await expect(renderCharacterAlbum(v)).rejects.toThrow(/Every scene carries/)
  })

  it('builds her page from her manifest, verification and album.json, her lead outfit first', async () => {
    const { v } = universe()
    const page = await renderCharacterAlbum(v)
    expect(page.html).toContain('<title>Rider Three · album</title>')
    expect(page.html).toContain('<span>2 outfits</span><span>6 portraits</span>')
    expect(page.html.indexOf('id="look-gala"')).toBeLessThan(page.html.indexOf('id="look-street"'))
    expect(page.html).toContain('<strong>Gala</strong><span class="status">Approved by owner</span>')
    expect(page.html).toContain('<strong>Street</strong><span class="status">Accepted unchanged by owner</span>')
    expect(page.html).toContain("for(const [id,left,right] of [['pair-mood','happy','sad']])")
    expect(page.html).toContain("['gala'].includes(asset.outfit)")
    expect(page.html).toContain("el(side+'-image').alt='Rider Three · '")
    expect(page.html).toContain('<footer>41 files kept</footer>')
    expect(page.html).toContain('Recorded expression reviews for this outfit')
    expect(page.html).not.toContain('id="tab-splash"')
  })
})

describe('a looks-only album', () => {
  it('gives a character with no dialogue portraits a looks-only album, lead outfit first, with no tabs', async () => {
    const v = join(temp(), 'v001')
    put(join(v, 'manifest.json'), { characterNames: { 'rider-four': 'Rider Four' }, outfits: ['street', 'armor'],
      fullBodyAssets: [{ outfit: 'street', image: 'street.png', prompt: 'street.txt', approval: { status: 'approved', by: 'owner' }, sourceVersion: 'v001' }, { outfit: 'armor', title: 'Combat armor', image: 'armor.png', approval: { status: 'approved', by: 'owner' }, sourceVersion: 'v001' }] })
    put(join(v, 'album.json'), { title: 'Rider Four · album', eyebrow: 'Invented', heading: 'Rider Four', intro: 'Two looks.', summary: ['{fullBody} looks'], leadOutfit: 'armor', approvedVersions: ['v001'], footer: '<footer>{fullBody} pictures</footer>' })
    put(join(v, 'review.html'), `<html><body>old${FLAGS}</body></html>`)
    const page = await renderCharacterAlbum(v)
    expect(page.html).toContain('<span>2 looks</span>')
    expect(page.html.indexOf('id="look-armor"')).toBeLessThan(page.html.indexOf('id="look-street"'))
    expect(page.html).toContain('<strong>Combat armor</strong><span class="status">Approved by owner</span>')
    expect(page.html).toContain(' · <a href="street.txt"')
    expect(page.html).not.toContain('id="tab-dialogue"')
    expect(page.html).not.toContain('<script>')
    expect(page.html).toContain('<footer>2 pictures</footer>')
    expect(page.html.split(FLAGS).length - 1).toBe(1)
  })

  it.each([false, true])('uses the Farm Base Art sequence with dialogue portraits set to %s', async (dialogue) => {
    const { v } = universe()
    const manifest = JSON.parse(readFileSync(join(v, 'manifest.json'), 'utf8'))
    const outfits = ['wedding', 'dinner', 'kimono', 'winter', 'spring', 'pajamas-1', 'garden-party',
      'farm-work', 'swimsuit', 'pajamas', 'magical-transformation-var02', 'magical-transformation-var01']
    put(join(v, 'manifest.json'), {
      ...manifest, outfits,
      assets: dialogue ? ['spring', 'dinner', 'kimono'].map(outfit => ({ ...manifest.assets[0], outfit })) : undefined,
      fullBodyAssets: outfits.map(outfit => ({ id: 'sample-' + outfit, outfit, image: `${outfit}.png`, ownerApproved: true })),
    })
    const config = JSON.parse(readFileSync(join(v, 'album.json'), 'utf8'))
    put(join(v, 'album.json'), { ...config, splashArt: { dir: '../../../splash-art', text: { expectedCount: 5 } } })
    const { html } = await renderCharacterAlbum(v, { farm: true })
    for (const label of ['Spring', 'Winter', 'Garden Party']) {
      expect(html).toContain('<strong>' + label + '</strong>')
    }
    expect(html).not.toMatch(/<strong>BASE\d{2}/)
    expect([...html.matchAll(/<section aria-label="([^"]+)"><h2>/g)].map(([, heading]) => heading))
      .toEqual(['Seasonal Outfits', 'Date Outfits', 'Combat'])
    expect(html).not.toContain('<strong>Wedding</strong>')
    expect(html).not.toContain('id="look-wedding"')
    expect(html).not.toContain('id="look-pajamas-1"')
    const dates = html.match(/<section aria-label="Date Outfits">([\s\S]*?)<\/section>/)?.[1]
    expect(dates).toContain('id="look-pajamas"')
    expect(dates).toContain('id="look-garden-party"')
    expect([...dates.matchAll(/id="look-([^"]+)"/g)].map(([, outfit]) => outfit))
      .toEqual(['pajamas', 'swimsuit', 'farm-work', 'garden-party'])
    expect(html).not.toMatch(/id="look-(dinner|kimono)"|href="(dinner|kimono)\.png"|data-outfit="(dinner|kimono)"/)
    expect(html).not.toContain('id="tab-splash"')
    if (dialogue) expect(html).toContain('data-outfit="spring"')
  })

})

describe('compact character portraits', () => {
  it('builds from pieces when state images are absent and preserves publication flags', async () => {
    const { v } = universe(), file = join(v, 'manifest.json'), m = JSON.parse(readFileSync(file, 'utf8'))
    const image = Buffer.from('synthetic source bytes'), hash = (await import('node:crypto')).createHash('sha256').update(image).digest('hex')
    for (const a of m.assets) { put(join(v, a.base), image); a.baseSha256 = hash; a.rgbaSha256 = 'b'.repeat(64); for (const o of a.outputs) { delete o.image; o.rgbaSha256 = 'c'.repeat(64) } }
    for (const f of m.faces) { put(join(v, f.file), image); f.sha256 = hash }
    put(file, m)
    const t = JSON.parse(readFileSync(join(v, 'album.json'), 'utf8')); t.compactPortraits = true; t.portraitSheets = [['review/spring.png', 'Spring expressions']]; put(join(v, 'album.json'), t)
    put(join(v, 'review.html'), `<html><body>old${FLAGS}</body></html>`)
    const page = await renderCharacterAlbum(v)
    const { Script } = await import('node:vm')
    for (const script of page.html.matchAll(/<script>([\s\S]*?)<\/script>/g)) expect(() => new Script(script[1])).not.toThrow()
    expect(page.html).toContain('decodePortraitPNG')
    expect(page.html).toContain(image.toString('base64'))
    expect(page.html).toContain('Spring expressions')
    expect(page.html).not.toContain('portraits-board-link')
    expect(page.html).not.toContain('src=\"undefined\"')
    expect(page.html.split(FLAGS).length - 1).toBe(1)
    put(join(v, m.faces[0].file), 'changed bytes')
    await expect(renderCharacterAlbum(v)).rejects.toThrow(/hash mismatch/)
  })
})

describe('the command', () => {
  it('writes only the pages, and --check then finds them identical', () => {
    const { base, u } = universe()
    const before = readdirSync(join(u, 'approved')).sort()
    const run = (...args) => execFileSync(process.execPath, [join(here, 'build.mjs'), ...args], { env: { ...process.env, UNIVERSES_DIR: base }, encoding: 'utf8' })
    expect(run('sky-city')).toContain('sky-city: 4 pages, 4 rewritten')
    expect(readdirSync(join(u, 'approved')).sort()).toEqual(before)
    expect(run('sky-city', '--check')).not.toContain('differs')
  })
})

describe('the helpers', () => {
  it('fills placeholders, keeps a flag block, and writes lists as the pages do', () => {
    expect(fill('{a} of {b.c}', { a: 1, b: { c: 2 } })).toBe('1 of 2')
    expect(() => fill('{missing}', {})).toThrow(/nothing fills \{missing\}/)
    expect(keepFlags('<html><body>new</body></html>', `<body>old${FLAGS}</body>`)).toBe(`<html><body>new${FLAGS}</body></html>`)
    expect(keepFlags('<body>x</body>', '<body>no block</body>')).toBe('<body>x</body>')
    expect(jsList(['dinner', "it's"])).toBe("['dinner','it\\'s']")
  })

  it('finds a folder as well as a file', async () => {
    expect(await exists(here)).toBe(true)
    expect(await exists(join(here, 'lib.mjs'))).toBe(true)
    expect(await exists(join(here, 'nowhere'))).toBe(false)
  })

  it('the committed code names no character, universe or source', () => {
    for (const f of readdirSync(here).filter((f) => f.endsWith('.mjs') && !f.endsWith('.test.mjs')))
      expect(readFileSync(join(here, f), 'utf8'), f).not.toMatch(/content\/authoring\/character-universes\/[^/\s]+\/characters\/[^/\s]+/i)
  })
})
