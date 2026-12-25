import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/** The five franchise boards. They are the only groups a Heroine is filed or shown under (UC60). */
export const rosterBoards = Object.freeze(['uma', 'gen', 'group-4', 'group-3', 'group-5'])
/** Folder names the roster used while part of the cast was filed by a story role. None may come back. */
export const retiredRosterFolders = Object.freeze(['guest-cast', 'bosses', 'boss-allies', 'boss-enemies', 'lieutenants',
  'human', 'elf', 'devil', 'angel', 'enemies', 'cast', 'characters', 'franchise-cast'])
const retiredCardFields = ['role', 'app', 'species', 'uma', 'opponent', 'opponents', 'album']
const retiredRowFields = ['kind', 'faction', 'role']
const retiredPath = /(?:^|\/)(?:guest-cast|boss-allies|boss-enemies|bosses|lieutenants|enemies\/cast)\//

const json = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
const plain = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

function strings(value, visit, at = '') {
  if (typeof value === 'string') visit(value, at)
  else if (Array.isArray(value)) value.forEach((entry, i) => strings(entry, visit, `${at}[${i}]`))
  else if (plain(value)) for (const [key, entry] of Object.entries(value)) strings(entry, visit, at ? at + '.' + key : key)
}

/**
 * Everything in one world's roster that would file or label a Heroine by a role. An empty list means one roster in five
 * groups. Dated study receipts keep the paths they were written with, so only the live records are read.
 */
export function rosterProblems(roster, foes = new Set()) {
  const problems = []
  for (const name of retiredRosterFolders) if (existsSync(join(roster, name))) problems.push(`${name}/ is a retired folder`)
  const file = join(roster, 'ranker', 'character-index.json')
  if (!existsSync(file)) return [...problems, 'ranker/character-index.json is missing']
  const index = json(file), people = new Map()
  for (const field of ['roleAlbums', 'labels', 'links', 'opponents']) if (index[field] !== undefined) problems.push(`the index still has "${field}"`)
  for (const field of ['officialBoards', 'dlcBoards']) {
    const boards = index[field] ?? []
    if (boards.map(board => board.id).join() !== rosterBoards.join()) problems.push(`${field} must be ${rosterBoards.join(', ')}`)
    for (const board of boards) for (const member of board.members) {
      if (people.has(member.identity)) problems.push(`${member.identity} is on two boards`)
      people.set(member.identity, member)
      const album = board.id === 'uma' ? 'characters' : 'franchise'
      if (member.album !== album) problems.push(`${member.identity} has the album kind "${member.album}"`)
    }
  }
  for (const member of index.history ?? []) {
    if (people.has(member.identity)) problems.push(`${member.identity} is on a board and in history`)
    people.set(member.identity, member)
  }
  for (const member of people.values()) {
    if (member.folder !== 'actors/' + member.identity) problems.push(`${member.identity} is filed in ${member.folder}`)
    if (member.opponent !== undefined) problems.push(`${member.identity} is listed as an opponent`)
    if (foes.has(member.identity)) problems.push(`${member.identity} is also on the enemy board`)
  }
  const actors = join(roster, 'actors')
  for (const entry of existsSync(actors) ? readdirSync(actors, { withFileTypes: true }) : []) {
    const card = join(actors, entry.name, 'character.json')
    if (!entry.isDirectory() || !existsSync(card)) continue
    const record = json(card)
    for (const field of retiredCardFields) if (record[field] !== undefined) problems.push(`actors/${entry.name} still has "${field}"`)
    if (record.kind !== undefined && record.kind !== 'character') problems.push(`actors/${entry.name} is a "${record.kind}"`)
  }
  for (const collection of ['approved', 'splash-art', 'dialogue-portraits']) {
    const manifest = join(roster, collection, 'manifest.json')
    if (!existsSync(manifest)) continue
    const record = json(manifest), ids = new Set()
    for (const row of Array.isArray(record.assets) ? record.assets : []) {
      if (ids.has(row.id)) problems.push(`${collection}: ${row.id} is listed twice`)
      if (row.id !== undefined) ids.add(row.id)
      if (row.unitId !== undefined && !people.has(row.unitId)) problems.push(`${collection}: ${row.id} belongs to nobody in the index`)
      for (const field of retiredRowFields) if (row[field] !== undefined) problems.push(`${collection}: ${row.id} still has "${field}"`)
    }
    strings(record, (value, at) => { if (retiredPath.test(value)) problems.push(`${collection}: ${at} points to ${value}`) })
  }
  return problems
}

/** Unit ids on the world's own enemy ladder: 90 separate people, never a Heroine. */
export function enemyUnits(enemies) {
  const units = new Set(), index = join(enemies, 'index.json')
  if (existsSync(index)) strings(json(index), (value, at) => { if (/(?:^|\.)unitId$/.test(at)) units.add(value) })
  return units
}
