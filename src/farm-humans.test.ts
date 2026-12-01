import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, test } from 'vitest'
import { prepareFarmHumans } from './farm-humans.js'
import { approvedFarmTranslationBase } from './farm-sections.js'
import { galleryPage } from './gallery-pages.js'
import { digest } from './private-art.js'

test('keeps Farm Human references until an approved baseline appears in Character Art', () => {
  const work = mkdtempSync(join(tmpdir(), 'farm-humans-')), cyberpunk = join(work, 'cyberpunk'), farm = join(work, 'farm-life')
  mkdirSync(farm)
  const write = (root: string, name: string, data: unknown) => {
    const file = join(root, name)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, Buffer.isBuffer(data) ? data : JSON.stringify(data))
  }
  const folder = 'enemies/cast/tier-1/01-rider/fern-guide'
  const original = Buffer.from('fixture image')
  const png = Buffer.alloc(24)
  Buffer.from('89504e470d0a1a0a', 'hex').copy(png)
  png.write('IHDR', 12)
  png.writeUInt32BE(2, 16)
  png.writeUInt32BE(3, 20)
  write(cyberpunk, folder + '/references/art.webp', original)
  write(cyberpunk, folder + '/character.json', {
    id: 'fern-guide', references: [{ kind: 'art', file: 'references/art.webp', sha256: digest(original) }],
  })
  write(cyberpunk, 'enemies/approved/pilot.png', png)
  write(cyberpunk, 'enemies/approved/manifest.json', { assets: [{
    id: 'fern-pilot', unitId: 'fern-guide', look: 'combat-station', image: 'pilot.png', sha256: digest(png),
    width: 2, height: 3, approval: { status: 'approved', by: 'owner' },
  }] })
  write(cyberpunk, 'cast/ranker-albums.json', {
    schemaVersion: 1, kind: 'ranker-albums', revision: 1, publishedAt: '2026-01-01',
    albums: { bosses: [{ folder, key: 'fern-guide', identity: 'fern-guide', name: 'Fern Guide', tier: 'T1', spot: 1 }] },
  })

  expect(prepareFarmHumans({ work })).toMatchObject({ ranked: 1, sourcePairs: 1, copiedImages: 0 })
  write(farm, folder + '/v001/test.png', png)
  const manifest = { fullBodyAssets: [{ id: 'test', outfit: 'garden-coat', title: 'Garden Coat Study', image: 'test.png' }] }
  write(farm, folder + '/v001/manifest.json', manifest)
  expect(prepareFarmHumans({ work, check: true }).changedFiles).toBe(0)
  expect(JSON.parse(readFileSync(join(farm, folder, 'v001/manifest.json'), 'utf8'))).toEqual(manifest)

  const render = (url: string) => galleryPage({ work, art: '', enemy: '' }, url, new URLSearchParams())
  expect(render('/gallery/farm-life')).toContain('/character-art/uma-farm/human')
  const member = render('/gallery/farm-life/human-umas/fern-guide')
  expect(member).toContain('Garden Coat Study')
  expect(member).toContain('Cyberpunk pilot suit')
  expect(member).toContain('Original reference')

  const baseline = {
    id: 'spring-base', unitId: 'fern-guide', outfit: 'spring', title: 'Spring Baseline', image: 'spring.png',
    baseline: true, width: 2, height: 3, sha256: digest(png),
  }
  write(farm, folder + '/v002/spring.png', png)
  write(farm, folder + '/active-study.json', { schemaVersion: 1, activeVersion: 'v002' })
  write(farm, folder + '/v002/manifest.json', { fullBodyAssets: [baseline] })
  const pending = render('/gallery/farm-life/human-umas/fern-guide')
  expect(pending).toContain('Spring Baseline')
  expect(pending).toContain('Authoring references')

  const routes = ['expressions', 'splash-art', 'sprites', 'pajama-outfits'].map(section =>
    `/character-art/uma-farm/human/fern-guide/${section}`)
  for (const route of routes) {
    expect(render(route)).toContain('Approve a Farm baseline in Base Art')
    expect(render(route)).not.toContain('Cyberpunk pilot suit')
  }

  write(farm, folder + '/active-study.json', { schemaVersion: 1, activeVersion: 'v002', ownerApproved: true })
  write(farm, folder + '/v002/manifest.json', { fullBodyAssets: [{ ...baseline, ownerApproved: true,
    approval: { status: 'approved', by: 'owner', on: '2026-01-02', sha256: digest(png) },
  }] })
  const approved = render('/gallery/farm-life/human-umas/fern-guide')
  expect(approved).toContain('Spring Baseline')
  expect(approved).toContain('>Approved</span>')
  expect(approved).not.toContain('Authoring references')
  expect(approved).not.toContain('Cyberpunk pilot suit')
  expect(approved).not.toContain('Original reference')
  expect(prepareFarmHumans({ work, check: true }).changedFiles).toBe(0)
  expect(approvedFarmTranslationBase(join(farm, folder), 'fern-guide')).toMatchObject({ version: 'v002', sha256: digest(png) })
  for (const route of routes) {
    const page = render(route)
    expect(page).toContain('Approved Farm baseline')
    expect(page).toContain(`${folder}/v002/spring.png`)
    expect(page).not.toContain('Original reference')
  }

  write(farm, folder + '/v002/spring.png', Buffer.concat([png, Buffer.from('changed')]))
  expect(() => approvedFarmTranslationBase(join(farm, folder), 'fern-guide')).toThrow('SHA-256')
  expect(render(routes[0]!)).toContain('Approve a Farm baseline in Base Art')
  expect(render(routes[0]!)).not.toContain(`${folder}/v002/spring.png`)

  const lanes = [['elf', 'elves'], ['devil', 'tieflings'], ['angel', 'aasimar']] as const
  const albums = Object.fromEntries(lanes.map(([role, type]) => {
    const id = `${role}-gardener`, home = `enemies/lieutenants/cast/tier-1/01-rider/${id}`
    write(farm, `${home}/active-study.json`, { activeVersion: 'v001', ownerApproved: true })
    write(farm, `${home}/v001/spring.png`, png)
    write(farm, `${home}/v001/manifest.json`, { fullBodyAssets: [{ ...baseline, unitId: id,
      approval: { status: 'approved', by: 'owner', on: '2026-01-02', sha256: digest(png) },
    }] })
    return [type, [{ identity: id, key: id, name: 'Garden Guide', folder: home, tier: 'T1' }]]
  }))
  const uma = { identity: 'orchard-runner', key: 'orchard-runner', name: 'Orchard Runner', folder: 'characters/orchard-runner', tier: 'T1' }
  write(farm, 'cast/ranker-albums.json', { schemaVersion: 1, kind: 'ranker-albums', albums: { ...albums, characters: [uma] } })
  for (const [role] of lanes) {
    const page = render(`/character-art/uma-farm/${role}/${role}-gardener/sprites`)
    expect(page).toContain('Approved Farm baseline')
    expect(page).toContain(`${role}-gardener/v001/spring.png`)
  }
  expect(render('/character-art/uma-farm/uma/orchard-runner/sprites')).not.toContain('Approve a Farm baseline')
})
