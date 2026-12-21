import { selectAuthoringBand } from '../src/ranker-album-data.js'
import { parseArgs } from 'node:util'
import { existsSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { authoring, content } from '../paths.mjs'
import { artRoles } from '../src/art-layout.js'
import { enemyMirror } from '../src/enemies.js'
import { approvedFarmWardrobePng, assertApprovedOutfitTrial, outfitPngPin, verifyOutfitPng } from '../src/farm-outfit-references.js'
import { approvedFarmTranslationBase } from '../src/farm-sections.js'
import { farmSpringConstructionReferences, farmSpringIdentityIntake } from '../src/farm-spring-intake.js'
import { assertFarmSeasonalStudy, farmSeasonalLineupPath, farmSeasonalLowerGarment, farmSeasonalVariantFor,
  loadFarmSeasonalLineup, type FarmSeason, type FarmSeasonalVariant } from '../src/farm-seasonal-lineup.js'
import { franchiseBoardIds } from '../src/franchise-tiers.js'
import { entries, franchiseGalleryBoards, universes } from '../src/gallery-data.js'
import { mirror } from '../src/lib.js'
import { identity, jsonFile, list, normalSourceFile, row } from '../src/private-art.js'

const mounts = { work: authoring, art: mirror, enemy: enemyMirror }
const farm = universes.find(universe => universe.slug === 'farm-life')!
const titles = { summer: 'Summer', spring: 'Spring', fall: 'Fall', winter: 'Winter' } as const
type Season = FarmSeason
type Board = typeof franchiseBoardIds[number]

const isBoard = (value: unknown): value is Board => franchiseBoardIds.some(id => id === value)
const read = (path: string) => row(jsonFile(normalSourceFile(content, path)))
const print = (value: unknown) => console.log(JSON.stringify(value, null, 2))

function loadLegacyStyles(season: Season, variants: FarmSeasonalVariant[]) {
  const title = titles[season]
  const manifest = read(`uma-farm/work/${season}/style-library.json`)
  const fitRow = row(manifest.fit)
  if (manifest.schemaVersion !== 1 || manifest.outfit !== season || fitRow.outfit !== 'garden-party' ||
      fitRow.variantId !== 'UMAVAR01' || !identity(fitRow.actorId) ||
      (season === 'spring' && manifest.jacketFitVariantId !== 'UMAVAR02') ||
      (season === 'fall' && manifest.layeringVariantId !== 'UMAVAR02') ||
      (season === 'winter' && manifest.necklineVariantId !== 'UMAVAR02')) {
    throw new Error(`Invalid Farm ${title} style library.`)
  }
  const fit = { outfit: fitRow.outfit, variantId: fitRow.variantId, actorId: fitRow.actorId, ...outfitPngPin(fitRow) }
  const source = row(manifest.source)
  const boardVersions = row(source.boardVersions)
  const expected = new Set(variants.filter(variant => variant.seasons[season].status !== 'pinned').map(variant => variant.sourceVariantId))
  if (season !== 'summer') expected.add('UMAVAR02')
  const required = new Set(expected)
  const styles = list(manifest.styles).map(row).filter(value => typeof value.variantId === 'string' && required.has(value.variantId)).map(value => {
    const { board, variantId, actorId, label, pattern, reviewVersion } = value
    if (!isBoard(board) || typeof variantId !== 'string' || !variantId.startsWith(board.toUpperCase() + 'VAR') ||
        !expected.delete(variantId) || !identity(actorId) || typeof label !== 'string' || !label.trim()) {
      throw new Error(`Invalid approved ${title} style entry.`)
    }
    const version = reviewVersion ?? boardVersions[board]
    if (typeof version !== 'string' || !/^v\d+$/.test(version)) {
      throw new Error(`Invalid ${title} review version for ${variantId}.`)
    }
    const pin = outfitPngPin(pattern)
    const dir = pin.path.slice(0, pin.path.lastIndexOf('/'))
    const suffix = `/outfit-reviews/${season}/${version}/candidate`
    if (dir !== 'uma-farm/work' + suffix && dir !== 'uma-farm/roster' + suffix) {
      throw new Error(`${variantId} must point to the pinned review version.`)
    }
    return { board, variantId, actorId, label, review: { version, dir }, pattern: pin }
  })
  if (expected.size) {
    throw new Error(`Missing mapped ${title} construction sources: ${[...expected].join(', ')}.`)
  }
  const byVariant = new Map(styles.map(style => [style.variantId, style]))
  return {
    fit, byVariant,
    jacketFit: season === 'spring' ? byVariant.get('UMAVAR02') : undefined,
    layeringExample: season === 'fall' ? byVariant.get('UMAVAR02') : undefined,
    necklineExample: season === 'winter' ? byVariant.get('UMAVAR02') : undefined,
  }
}

type LegacyLibrary = ReturnType<typeof loadLegacyStyles>
type SeasonalStyle = NonNullable<ReturnType<LegacyLibrary['byVariant']['get']>>

async function verifyStyles(season: Season, styles: SeasonalStyle[], fit: LegacyLibrary['fit'],
  jacketFit?: SeasonalStyle) {
  const reviews = new Map([...new Set(styles.map(style => style.review.dir))].map(dir => {
    const review = read(dir + '/manifest.json')
    const expectedVersion = styles.find(style => style.review.dir === dir)!.review.version
    if (review.schemaVersion !== 1 || review.outfit !== season || review.version !== expectedVersion) {
      throw new Error(`The pinned ${titles[season]} review is unavailable.`)
    }
    return [dir, list(review.trials).map(row)] as const
  }))
  return Promise.all(styles.map(async ({ review, ...style }) => {
    const matches = reviews.get(review.dir)!.filter(trial =>
      trial.board === style.board && trial.actorId === style.actorId && trial.variantId === style.variantId)
    if (matches.length !== 1 || !matches[0]) throw new Error(`Missing the approved ${style.variantId} trial.`)
    assertApprovedOutfitTrial(matches[0], style.pattern, fit, style.variantId)
    if (jacketFit && style.variantId !== jacketFit.variantId) {
      const generation = row(matches[0].generation)
      const refs = [generation.references, generation.designReferences].flatMap(value => Array.isArray(value) ? value.map(row) : [])
      if (!refs.some(ref => ref.role === 'approved-spring-jacket-and-crop-fit' && ref.sha256 === jacketFit.pattern.sha256)) {
        throw new Error(`The shared Spring jacket and crop fit differs from the approved ${style.variantId} study.`)
      }
    }
    return { ...style, reviewVersion: review.version, pattern: await verifyOutfitPng(content, style.pattern, style.variantId) }
  }))
}

function assignment(variant: FarmSeasonalVariant, season: Season) {
  return { variantId: variant.variantId, sourceVariantId: variant.sourceVariantId,
    lowerGarment: farmSeasonalLowerGarment(variant, season), referenceStatus: variant.seasons[season].status }
}

async function verifySeasonalStyle(season: Season, variant: FarmSeasonalVariant, legacy: LegacyLibrary) {
  const reference = assertFarmSeasonalStudy(content, variant, season)
  const master = await verifyOutfitPng(content, reference.image, `${variant.variantId} ${season} ${reference.status}`)
  if (reference.status === 'pinned') {
    return { ...assignment(variant, season), constructionSource: 'approved-seasonal-pin', actorId: variant.actorId,
      reviewVersion: reference.version, study: reference.study, pattern: master }
  }
  const source = legacy.byVariant.get(variant.sourceVariantId)
  if (!source) throw new Error(`Missing mapped ${titles[season]} construction source ${variant.sourceVariantId}.`)
  const [fallback] = await verifyStyles(season, [source], legacy.fit, legacy.jacketFit)
  return { ...assignment(variant, season), constructionSource: 'mapped-approved-legacy-pattern',
    actorId: source.actorId, reviewVersion: fallback!.reviewVersion, pattern: fallback!.pattern,
    awaitingReview: { actorId: variant.actorId, version: reference.version, study: reference.study, image: master } }
}

function wardrobePalette(folder: string, actorId: string) {
  const file = resolve(folder, 'character.json')
  if (!existsSync(file)) return null
  const character = relative(content, file).replaceAll('\\', '/')
  const card = read(character)
  if (card.id !== actorId) throw new Error('The selected Farm palette record belongs to another actor.')
  const notes = card.authoringNotes
  const colorIdentity = notes && typeof notes === 'object' && !Array.isArray(notes) ? row(notes).colorIdentity : undefined
  return colorIdentity ? { character, colorIdentity } : null
}

async function run(season: Season) {
  const title = titles[season]
  const usage = `pnpm farm:${season} --check
pnpm farm:${season} --styles [--board <board>]
pnpm farm:${season} --queue [--board <board>] [--tier <1-4> | --dlc <1-4>]
pnpm farm:${season} --actor <id> [--board <board>]
pnpm farm:${season} --board <board> (--tier <1-4> | --dlc <1-4>) --spot <1-10>
Boards: ${franchiseBoardIds.join(', ')}${season === 'spring' ? `
pnpm farm:spring --intake --actor <id> [--board <board>]
pnpm farm:spring --intake --board <board> (--tier <1-4> | --dlc <1-4>) --spot <1-10>
pnpm farm:spring --intake --role <uma|human|elf|devil|angel> --actor <id>` : ''}`
  const { values } = parseArgs({ options: {
    help: { type: 'boolean' }, check: { type: 'boolean' }, styles: { type: 'boolean' }, queue: { type: 'boolean' },
    actor: { type: 'string' }, board: { type: 'string' }, tier: { type: 'string' }, dlc: { type: 'string' }, spot: { type: 'string' },
    intake: { type: 'boolean' }, role: { type: 'string' },
  } })
  if (values.help || Object.keys(values).length === 0) return console.log(usage)
  const { check, styles, queue, actor, board, tier, spot, intake, role } = values
  const dlc = values.dlc
  const selectedBand = selectAuthoringBand(tier, dlc)
  const albumRole = artRoles.find(item => item.slug === role)
  const bySlot = spot !== undefined
  if ([check, styles, queue, actor !== undefined, bySlot].filter(Boolean).length !== 1 ||
      (board !== undefined && (!isBoard(board) || check)) ||
      (selectedBand !== undefined && !queue && !bySlot && !actor) ||
      (actor !== undefined && !identity(actor)) ||
      (intake && (season !== 'spring' || (!actor && !bySlot))) ||
      (role !== undefined && (!albumRole || !intake || !actor || board || selectedBand || bySlot)) ||
      (bySlot && (!board || !selectedBand || !/^(?:[1-9]|10)$/.test(spot)))) throw new Error(usage)

  const lineup = loadFarmSeasonalLineup(content)
  const library = loadLegacyStyles(season, lineup.variants)
  const verifyLegacy = (styles: SeasonalStyle[]) => verifyStyles(season, styles, library.fit, library.jacketFit)
  const verify = (variant: FarmSeasonalVariant) => verifySeasonalStyle(season, variant, library)
  if (styles) return print(await Promise.all(lineup.variants.map(verify)))

  const boards = franchiseGalleryBoards(mounts, farm, dlc !== undefined).filter(group => isBoard(group.id))
  if (!franchiseBoardIds.every(id => boards.some(group => group.id === id))) {
    throw new Error(`Install the Farm Ranker boards before looking up ${title} work.`)
  }
  const placements = boards.flatMap(group => group.members.flatMap(member => {
    const { identity: actorId, spot, tier, name } = member
    if (!actorId || spot === undefined || !Number.isInteger(spot) || spot < 1 || spot > 10) return []
    const variant = lineup.variants[spot - 1]!
    return [{ member, variant, rank: { board: group.id, tier, spot, actorId, name, rankerRevision: group.revision,
      ...assignment(variant, season) } }]
  }))
  const matches = placements.filter(({ rank }) => (!board || rank.board === board) && (!selectedBand || rank.tier === selectedBand) &&
    (!spot || rank.spot === Number(spot)) && (!actor || rank.actorId === actor))
  if (queue) return print(matches.map(({ rank }) => rank).sort((a, b) =>
    a.tier.localeCompare(b.tier) || a.spot - b.spot))

  const verifiedFit = async () => ({ ...library.fit, ...await verifyOutfitPng(content, library.fit, `${title} shared fit`) })
  const example = library.jacketFit ?? library.layeringExample ?? library.necklineExample
  const verifiedExample = async () => example ? (await verifyLegacy([example]))[0] : undefined
  if (check) {
    const [fit, styles, benchmark, construction] = await Promise.all([verifiedFit(), Promise.all(lineup.variants.map(verify)), verifiedExample(),
      season === 'spring' ? farmSpringConstructionReferences(content) : undefined,
    ])
    const selectedReferences = await Promise.all(styles.filter(style => style.referenceStatus === 'pinned').map(async style => {
      const wearer = boards.find(board => board.id === 'uma')?.members.find(member => member.identity === style.actorId)
      if (!wearer) return false
      const selected = await approvedFarmWardrobePng(mounts, content, wearer, season)
      return selected?.sha256 === style.pattern.sha256
    }))
    return print({ lineup: farmSeasonalLineupPath, lineupRankerRevision: lineup.rankerRevision, review: lineup.review,
      styleReferences: styles.length, placements: placements.length, fit,
      approvedPins: selectedReferences.length, pendingPins: styles.length - selectedReferences.length,
      referenceAlbums: { matching: selectedReferences.filter(Boolean).length, total: selectedReferences.length },
      ...(library.jacketFit ? { jacketFit: benchmark } : {}),
      ...(construction ? { construction } : {}),
      ...(library.layeringExample ? { layeringExample: benchmark } : {}),
      ...(library.necklineExample ? { necklineExample: benchmark } : {}),
      styles,
    })
  }
  if (albumRole) {
    const matchesInRole = entries(mounts, farm, albumRole.type).filter(entry => (entry.identity ?? entry.id) === actor)
    if (matchesInRole.length !== 1 || !matchesInRole[0]) throw new Error('Expected one actor in the selected Farm album.')
    if (!matches.length) {
      const entry = matchesInRole[0]
      const identityIntake = farmSpringIdentityIntake(content, entry.referenceFolder ?? entry.folder, actor!)
      const spring = approvedFarmTranslationBase(entry.folder, actor!)
      const [fit, jacketFit, construction] = await Promise.all([
        verifiedFit(), verifiedExample(), farmSpringConstructionReferences(content),
      ])
      return print({ actorId: actor, role, name: entry.name,
        status: spring ? 'Ready for Spring re-authoring' : 'Ready for first Spring draft',
        ...identityIntake, references: { spring: spring ?? null, jacketFit, fit, construction },
        wardrobe: 'Use the actor’s recorded Spring design brief.',
      })
    }
  }
  if (matches.length !== 1 || !matches[0]) throw new Error('Expected one ranked character. Use --queue to find the actor ID, board, tier, and spot.')
  const { member, rank, variant } = matches[0]
  const folder = member.referenceFolder ?? member.folder
  const palette = wardrobePalette(folder, rank.actorId)
  if (intake) {
    const identityIntake = farmSpringIdentityIntake(content, folder, rank.actorId)
    const [spring, springStyle, jacketFit, fit, construction] = await Promise.all([
      approvedFarmWardrobePng(mounts, content, member, 'spring'),
      verify(variant), verifiedExample(),
      verifiedFit(), farmSpringConstructionReferences(content),
    ])
    return print({ ...rank, status: spring ? 'Ready for Spring re-authoring' : 'Ready for first Spring draft',
      ...identityIntake, palette, references: { spring: spring ?? null, springStyle, jacketFit, fit, construction },
    })
  }
  const [spring, style, benchmark, fit, current] = await Promise.all([
    approvedFarmWardrobePng(mounts, content, member, 'spring'),
    verify(variant), verifiedExample(),
    verifiedFit(),
    approvedFarmWardrobePng(mounts, content, member, season === 'spring' ? 'summer' : season),
  ])
  const result = { ...rank, palette, status: spring ? `Ready for ${title} authoring` : 'Awaiting approved Spring' }
  const base = { spring: spring ?? null, fit }
  if (season === 'fall') {
    return print({ ...result, references: { ...base, fall: style, layeringExample: benchmark }, currentFall: current ?? null })
  }
  if (season === 'winter') {
    return print({ ...result, references: { ...base, winter: style, necklineExample: benchmark }, currentWinter: current ?? null })
  }
  const wardrobe = season === 'spring' ? { springStyle: style, jacketFit: benchmark } : { summer: style }
  print({ ...result, references: { spring: base.spring, ...wardrobe, fit }, currentSummer: current ?? null })
}

export function runFarmSeasonal(season: Season) {
  return run(season).catch(error => { console.error(error.message); process.exitCode = 1 })
}
