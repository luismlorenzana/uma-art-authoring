import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { pajamaSlots } from '../src/farm-night-art.mjs'
import { authoring } from '../paths.mjs'
import { pajamaSlots } from '../src/farm-night-art.mjs'
import { categoryFolder, artCategories, categoriesFor, type ArtCategory } from '../src/art-categories.js'
import { artTypes, entries, universes } from '../src/gallery-data.js'

const dryRun = process.argv.includes('--dry-run')
const check = process.argv.includes('--check')
const categoryAt = process.argv.indexOf('--category')
const selected = categoryAt < 0 ? undefined : process.argv[categoryAt + 1]
const universeAt = process.argv.indexOf('--universe')
const slug = universeAt < 0 ? 'farm-life' : process.argv[universeAt + 1]
const universe = universes.find((entry) => entry.slug === slug)
if (!universe) throw new Error('Choose a known universe for category folders.')
const available = Object.entries(categoriesFor(universe.slug)).filter(([key]) => key !== 'duo-splash')
if (categoryAt >= 0 && !available.some(([key]) => key === selected)) throw new Error('Choose an additional category supported by this universe.')
const config = Object.fromEntries(available.filter(([key]) => !selected || key === selected))
if (!Object.keys(config).length) throw new Error('This universe has no additional character categories.')
const roles = universe.slug === 'cyberpunk' ? ['characters', 'bosses', 'lieutenants'] as const
  : universe.slug === 'high-fantasy' ? ['characters', 'bosses', 'lieutenants'] as const : ['characters'] as const
let created = 0
function create(file: string, body: string) {
  if (existsSync(file)) return
  created++
  if (dryRun || check) return
  mkdirSync(dirname(file), { recursive: true })
  try { writeFileSync(file, body, { flag: 'wx' }) } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'EEXIST') throw error
  }
}
for (const role of roles) {
  const roster = entries({ work: authoring, art: '', enemy: '' }, universe, role)
  if (!roster.length || (role === 'characters' && roster.filter(entry => entry.tier !== 'Unranked').length !== 50)) throw new Error('Prepare the cast before the category folders.')
  for (const [key, { label, kind }] of Object.entries(config) as [ArtCategory, typeof artCategories[ArtCategory]][]) {
    const folder = join(authoring, universe.slug, ...(role === 'characters' ? [] : artTypes[role].folder), categoryFolder(key))
    create(join(folder, 'approved', 'manifest.json'), JSON.stringify({ collection: label, category: key, album: role, assets: [] }, null, 2) + '\n')
    for (const character of entries({ work: authoring, art: '', enemy: '' }, universe, role, key)) {
      const file = join(character.folder, 'brief.md')
      const source = relative(character.folder, join(character.referenceFolder!, 'character.json')).split(sep).join('/')
      const referenceWorld = universe.slug === 'high-fantasy' ? 'Quest' : 'Farm'
      const spriteGuide = universe.slug === 'high-fantasy' ? 'quest-art-albums' : 'farm-character-sprites'
      create(file, `# ${character.name}\n\n${label} · ${character.tier}\n\n[Identity and ${key === 'character-sprites' ? referenceWorld + ' references' : 'baseline'}](${source})\n\nSave new art in v001/, v002/, and subsequent studies. ` +
        `Use ${kind === 'splash' ? 'assets' : 'fullBodyAssets'} in the version manifest and record exact owner approval before publishing.\n` +
        (key === 'character-sprites' ? `\nUse the character’s existing owner-approved ${referenceWorld} art as references; keep native PNG sprite images or sheets in this collection. Preserve transparency, dimensions and exact hashes. Record the sprite pose, direction and frame layout in the study before review; empty templates do not approve a style, animation set or frame size. Do not put sprite sheets in the wardrobe or splash manifests. Read docs/${spriteGuide}.md in the Art repo before authoring or publishing.\n` : '') +
        (universe.slug === 'farm-life' && (key === 'pajama-outfits' || key === 'pajama-splash')
          ? '\nActive slots: ' + pajamaSlots.map(slot => 'PJM' + String(slot).padStart(2, '0')).join(', ') + '. Keep the slot IDs. Each slot uses one bed-recline splash.\n' : '') +
        (universe.slug === 'farm-life' && kind === 'look' && key !== 'character-sprites' ? '\nRead docs/farm-life-expressions.md in the Art repo before planning expression reviews. Slot 1 also covers the earlier night-in or wedding-night story scenes. Later slots require Neutral, Tender and Loving. Keep existing approvals and use the exact numbered portrait keys.\n' : ''))
      if (key === 'character-sprites') {
        create(join(character.folder, 'active-study.json'), JSON.stringify({ character: character.name, activeVersion: 'v001', ownerApproved: false }, null, 2) + '\n')
        create(join(character.folder, 'v001', 'manifest.json'), JSON.stringify({ schemaVersion: 1, category: key, characterNames: { [character.key]: character.name }, fullBodyAssets: [] }, null, 2) + '\n')
      }
    }
  }
}
console.log(`${Object.keys(config).length} additional collections per album across ${roles.length} ${universe.title} album types. ${created} files ${check ? 'missing' : dryRun ? 'to create' : 'created'}.`)
if (check && created) throw new Error('Category preparation is incomplete; run the category preparation command without --check.')
