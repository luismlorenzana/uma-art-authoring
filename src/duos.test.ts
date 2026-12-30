import { expect, test } from 'vitest'
import { galleryPage } from './gallery-pages.js'
import { mediaFile } from './gallery-data.js'
import { planPush, type Collection } from './lib.js'
import { retiredRoute } from './retired-album-media.js'

const mounts = { work: 'fixture', art: 'fixture', enemy: 'fixture' }
test.each(['uma-farm','uma-cyberpunk','uma-quest'])('blocks retired pages, filters and media in %s', game => {
  const root = '/character-art/' + game
  for (const role of ['duos','duo-splash','combat-sprites','character-sprites','sprites','profile-crops']) {
    expect(galleryPage(mounts, root + '/' + role, new URLSearchParams())).toBeNull()
    for (const key of ['view','tab','category','filter']) {
      expect(retiredRoute(root, new URLSearchParams({ [key]:role }))).toBe(true)
    }
    expect(retiredRoute('/_gallery/media/work/' + game + '/categories/' + role + '/image.png',new URLSearchParams())).toBe(true)
    expect(mediaFile(mounts.work,[game,'categories',role,'image.png'])).toBeNull()
  }
  expect(retiredRoute(root + '/%64uo-splash', new URLSearchParams())).toBe(true)
  expect(retiredRoute(root + '/Dialogue-Portraits/Emotes/v001/neutral.png', new URLSearchParams())).toBe(true)
  expect(retiredRoute(root + '/tier-2/group-3/fixture-one/expressions',new URLSearchParams())).toBe(false)
})

test('excludes retired selections from a fresh upload plan', () => {
  const collection = { universe:'farm-life', refused:[], order:[], looks:['duo-splash','character-sprites'].map(category =>
    ({ id:category, category, character:'Fixture', outfit:'spring' })) } as unknown as Collection
  const plan = planPush(collection,null,'2026-01-01')
  expect(plan.upload).toEqual([])
  expect(plan.index.looks).toEqual([])
})
