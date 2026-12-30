import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'

function run(...args) {
  return spawnSync(process.execPath, ['--import','tsx','tools/farm-expressions.mjs', ...args],{ encoding:'utf8' })
}

it('the previous all-looks flag resolves one shared set', () => {
  const result = run('plan', '--all-looks')
  expect(result.status).toBe(0)
  expect(JSON.parse(result.stdout)).toMatchObject({ minimumReviews:11, rows:[{outfit:'spring'}] })
})
it('returns zero work when supplied retired looks only', () => {
  expect(JSON.parse(run('plan','--outfits','wedding,winter').stdout).rows).toEqual([])
})
it('fails before opening historical wardrobe files or writing studies', () => {
  for(const args of [['check','--manifest','fixture.json'],['plan','--wardrobe','fixture.json'],['plan','--out','fixture.json']]){
    const blocked = run(...args)
    expect(blocked.status).not.toBe(0)
    expect(blocked.stderr).toContain('retired')
  }
})
