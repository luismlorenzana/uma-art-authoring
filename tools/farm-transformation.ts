import { selectAuthoringBand } from '../src/ranker-album-data.js'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { authoring, content } from '../paths.mjs'
import { enemyMirror } from '../src/lib.js'
import { approvedFarmWardrobePng, farmReviewBoard } from '../src/farm-outfit-references.js'
import { farmTransformationRegister, verifyFarmTransformationBases } from '../src/farm-transformation.js'
import { franchiseBoardIds } from '../src/franchise-tiers.js'
import { franchiseGalleryBoards, universes } from '../src/gallery-data.js'
import { mirror } from '../src/lib.js'
import { identity, jsonFile, normalSourceFile, row } from '../src/private-art.js'

const usage = `pnpm farm:transformation --check
pnpm farm:transformation --queue [--board <group>] [--tier <1-4> | --dlc <1-4>]
pnpm farm:transformation --actor <ranker-id> [--board <group>]`

async function run() {
  const { values: { check, queue, actor, board, tier, dlc } } = parseArgs({ options: {
    check: { type: 'boolean' }, queue: { type: 'boolean' }, actor: { type: 'string' },
    board: { type: 'string' }, tier: { type: 'string' }, dlc: { type: 'string' },
  } })
  const selectedBand = selectAuthoringBand(tier, dlc)
  if ([check, queue, actor].filter(Boolean).length !== 1 || (actor !== undefined && !identity(actor)) ||
      (board !== undefined && !farmReviewBoard(board)) ||
      (selectedBand !== undefined && !queue && !actor) || (check && board)) throw new Error(usage)

  const bases = await verifyFarmTransformationBases(content)
  const assignments = bases.map(({ variantId, number, outfit }) => ({ variantId, baseArtNumber: number, outfit }))
  const print = (value: unknown) => console.log(JSON.stringify(value, null, 2))
  if (check) return print({ register: farmTransformationRegister, bases })

  const mounts = { work: authoring, art: mirror, enemy: enemyMirror }
  const farm = universes.find(universe => universe.slug === 'farm-life')!
  const boards = franchiseGalleryBoards(mounts, farm, dlc !== undefined)
  if (!franchiseBoardIds.every(id => boards.some(group => farmReviewBoard(group.id) === farmReviewBoard(id)))) throw new Error('Install the Farm Ranker boards first.')
  const placements = boards.filter(group => !board || farmReviewBoard(group.id) === farmReviewBoard(board)).flatMap(group => group.members.flatMap(member => {
    if (!member.identity || !member.spot || (actor && member.identity !== actor) ||
        (selectedBand !== undefined && member.tier !== selectedBand)) return []
    return [{ member, rank: { board: group.id, tier: member.tier, spot: member.spot, rankerRevision: group.revision,
      actorId: member.identity, name: member.name } }]
  }))
  if (queue) return print({ assignments, characters: placements.map(({ rank }) => rank) })
  const match = placements[0]
  if (placements.length !== 1 || !match) throw new Error('Expected one ranked actor. Use --queue to confirm the ID and board.')
  const { member, rank } = match
  const record = row(jsonFile(normalSourceFile(content, join(member.folder, 'character.json'))))
  const [spring, ...current] = await Promise.all(['spring', ...assignments.map(base => base.outfit)]
    .map(outfit => approvedFarmWardrobePng(mounts, content, member, outfit)))
  return print({ ...rank, album: member.folder, status: spring ? 'Ready for combat outfit authoring' : 'Awaiting approved Spring',
    spring: spring ?? null, colorIdentity: record.colorIdentity ?? null,
    bases: bases.map((base, index) => ({ ...base, selected: current[index] ?? null })) })
}

run().catch(error => { console.error(error.message); process.exitCode = 1 })
