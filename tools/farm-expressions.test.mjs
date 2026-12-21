import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), cli = join(root, 'tools/farm-expressions.mjs'), folders = []
afterEach(() => { for (const f of folders.splice(0)) rmSync(f, { recursive: true, force: true }) })
function fixture() { const folder = mkdtempSync(join(tmpdir(), 'farm-expression-plan-')); folders.push(folder);return folder }
function run(args, folder) { return spawnSync(process.execPath, ['--import', 'tsx', cli, ...args], { cwd: root, env: { ...process.env, UMA_ART_CONTENT: folder }, encoding: 'utf8' }) }
describe('Farm expression planner command', () => {
  it('writes a new private plan and refuses overwriting it or writing outside content', () => {
    const folder = fixture(), file = join(folder, 'reviews/plan.json')
    expect(run(['plan', '--all-looks', '--out', file], folder).status).toBe(0)
    const full = JSON.parse(readFileSync(file, 'utf8'))
    expect(full.minimumReviews).toBe(91)
    expect(full.rows.map(row => row.outfit)).not.toContain('pajamas-1')
    expect(full.rows.map(row => row.outfit)).not.toContain('pajamas-playful')
    expect(full.rows.map(row => row.outfit)).not.toContain('wedding-night')
    expect(run(['plan', '--out', file], folder).status).not.toBe(0)
    expect(run(['plan', '--out', join(dirname(folder), 'outside.json')], folder).stderr).toContain('under content/')
  })
  it('plans from approved wardrobe keys, older category titles, and an existing portrait manifest', () => {
    const folder = fixture()
    const standard = join(folder, 'standard.json'), pajamas = join(folder, 'pajamas.json')
    const formal = join(folder, 'categories/wedding-anniversary-outfits/characters/orchard-runner/v001/manifest.json')
    mkdirSync(dirname(formal), { recursive: true })
    const portraits = join(folder, 'portraits.json')
    writeFileSync(standard, JSON.stringify({ category: 'standard', fullBodyAssets: [{ outfit: 'spring', ownerApproved: true },
      { outfit: 'summer' }, { outfit: 'kimono', ownerApproved: true }, { outfit: 'dinner', ownerApproved: true }] }))
    writeFileSync(pajamas, JSON.stringify({ category: 'pajama-outfits', fullBodyAssets: [
      { outfit: 'pajamas', title: 'PJM01 · Orchard', approval: { status: 'approved' } },
      { outfit: 'pajamas', title: 'PJM03 · Retired', ownerApproved: true },
    ] }))
    writeFileSync(formal, JSON.stringify({ fullBodyAssets: [
      { outfit: 'wedding-anniversary-1', title: 'AN01 · Orchard', ownerApproved: true },
    ] }))
    writeFileSync(portraits, JSON.stringify({ outfits: ['spring'], assets: [{ outfit: 'spring', neutralOwnerApproved: true }] }))
    const result = run(['plan', '--manifest', portraits, '--wardrobe', standard, '--wardrobe', pajamas, '--wardrobe', formal], folder)
    expect(result.stderr).toBe('')
    expect(result.status).toBe(0)
    const plan = JSON.parse(result.stdout)
    expect(plan.rows.map(row => row.outfit)).toEqual(['spring'])
    expect(plan.minimumReviews).toBe(15)
    expect(plan.rows[0].pendingOwnerApproval).not.toContain('neutral')
  })
  it('skips a retired wardrobe supplied on its own', () => {
    const folder = fixture(), wardrobe = join(folder, 'wardrobe.json')
    writeFileSync(wardrobe, JSON.stringify({ category: 'pajama-outfits', fullBodyAssets: [
      { outfit: 'pajamas-1', title: 'PJM02 · Orchard', ownerApproved: true },
    ] }))
    const result = run(['plan', '--wardrobe', wardrobe], folder)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('no active approved outfits')
  })
  it('fails approval checking when a recorded state remains a candidate', () => {
    const folder = fixture(), manifest = join(folder, 'manifest.json')
    writeFileSync(manifest, JSON.stringify({ outfits: ['wedding'], assets: [{ outfit: 'wedding', neutralOwnerApproved: true, outputs: ['happy', 'laughing', 'tender', 'tearful-joy'].map(expression => ({ expression, ownerApproved: true })).concat([ { expression: 'loving', ownerApproved: false }]) }], faces: ['happy', 'laughing', 'tender', 'loving', 'tearful-joy'].map(expression => ({ expression })) }))
    const coverage = run(['check', '--manifest', manifest], folder), approved = run(['check', '--manifest', manifest, '--approved'], folder)
    expect(coverage.status).toBe(0)
    expect(approved.status).toBe(1)
    expect(JSON.parse(approved.stdout).problems).toEqual(['wedding/loving: owner approval pending'])
    expect(JSON.parse(approved.stdout).approvalGranted).toBe(false)
  })
})
