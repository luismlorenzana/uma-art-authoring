import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { reseal, substitutions, termTable, transform } from './migrate-soul-albums.mjs'

const soul = 'soul-00112233-4455-4677-8899-aabbccddeeff'
const aliases = termTable()
aliases.add('outside-id', soul)
aliases.add('365', soul)
const names = termTable()
names.add('Old Display', 'New Display')
const groups = new Map([['gen', 'group-2']])
const replace = substitutions(aliases, names, groups)
const checksum = value => createHash('sha256').update(value).digest('hex')

test('moves identity across the actor, approval, base references and gallery path', () => {
  expect(transform({
    actorId: '365', board: 'gen', franchise: 'Other catalog', characterNames: { 'outside-id': 'Old Display' },
    approval: { status: 'approved', by: 'owner', imageSha256: 'f'.repeat(64) },
    review: '/character-art/uma-farm/gen/outside-id',
    references: [{ kind: 'face', file: 'references/original.png' }, { kind: 'farm-base', file: 'actors/365/base.png' }],
  }, replace, groups)).toEqual({
    actorId: soul, board: 'group-2', characterNames: { [soul]: 'New Display' },
    approval: { status: 'approved', by: 'owner', imageSha256: 'f'.repeat(64) },
    review: '/character-art/uma-farm/group-2/' + soul, references: [{ kind: 'farm-base', file: 'actors/' + soul + '/base.png' }],
  })
})

test('updates technical receipts transitively and preserves the selected picture pin', () => {
  const picture = checksum('approved artwork')
  const raw = Buffer.from('before')
  const manifest = Buffer.from('after ' + picture)
  const approval = Buffer.from('approval of ' + checksum(raw))
  const receipt = Buffer.from('receipt for ' + checksum(approval))
  const result = reseal([
    { before: receipt, after: receipt },
    { before: approval, after: approval },
    { before: raw, after: manifest },
  ])
  expect(result[2].after).toEqual(manifest)
  expect(String(result[1].after)).toBe('approval of ' + checksum(manifest))
  expect(String(result[0].after)).toBe('receipt for ' + checksum(result[1].after))
})
