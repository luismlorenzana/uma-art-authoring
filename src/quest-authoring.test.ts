import { expect, it } from 'vitest'
import { questLinks } from './quest-authoring.js'

it('preserves legacy Quest related-cast links for albums without ranked links', () => {
  const document = { schemaVersion: 1, kind: 'quest-authoring-relationships', groups: [{
    uma: { id: 'rider-one', key: 'rider', name: 'Fixture Rider' },
    human: { id: 'guide-one', name: 'Fixture Guide' },
    elves: [{ id: 'elf-one', name: 'Fixture Elf' }],
  }] }
  expect(questLinks('', 'characters', 'rider', document).map(link => link.id)).toEqual(['guide-one', 'elf-one'])
  expect(questLinks('', 'bosses', 'guide-one', document).map(link => link.id)).toEqual(['rider', 'elf-one'])
  expect(questLinks('', 'lieutenants', 'elf-one', document).map(link => link.id)).toEqual(['rider', 'guide-one'])
})
