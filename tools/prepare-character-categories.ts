import { albumIndexPath, isLegacyRoleTier, isOfficialTier, normalizeAlbumIndex } from '../src/ranker-album-data.js'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { authoring } from '../paths.mjs'
import { categoryFolder, artCategories, categoriesFor, type ArtCategory } from '../src/art-categories.js'
import { categoryEntry, franchiseGalleryBoards, roleAlbumFolders, entries, universes } from '../src/gallery-data.js'
import { universeId, rosterPath } from '../src/workspace-layout.mjs'
import { prepareQuestAlbums } from '../src/quest-albums.js'

const dryRun = process.argv.includes('--dry-run')
const check = process.argv.includes('--check')
const categoryAt = process.argv.indexOf('--category')
const selected = categoryAt < 0 ? undefined : process.argv[categoryAt + 1]
const universeAt = process.argv.indexOf('--universe')
const slug = universeAt < 0 ? 'farm-life' : universeId(process.argv[universeAt + 1])
const universe = universes.find((entry) => entry.slug === slug)
if (!universe) throw new Error('Choose a known universe for category folders.')
const available = Object.entries(categoriesFor(universe.slug)).filter(([key]) => key !== 'duo-splash')
if (categoryAt >= 0 && !available.some(([key]) => key === selected)) throw new Error('Choose an additional category supported by this universe.')
const config = Object.fromEntries(available.filter(([key]) => !selected || key === selected))
if (!Object.keys(config).length) throw new Error('This universe has no additional character categories.')
if (universe.slug === 'high-fantasy') {
  console.log(JSON.stringify(prepareQuestAlbums({ work: authoring, dryRun, check, dlc: process.argv.includes('--dlc') ? 'all' : undefined })))
  process.exit(0)
}
const home = rosterPath(authoring, universe.slug)
const indexFile = albumIndexPath(home)
const installed = existsSync(indexFile) ? normalizeAlbumIndex(JSON.parse(readFileSync(indexFile, 'utf8'))) : {}
const stable = installed.actorLayout === 'stable-id'
const mounts = { work: authoring, art: '', enemy: '' }
const dlc = process.argv.includes('--dlc')
const shared = stable ? franchiseGalleryBoards(mounts, universe, dlc).flatMap(board => board.members)
  .filter(actor => dlc ? !isOfficialTier(actor.tier) : isOfficialTier(actor.tier)) : []
if (stable && !dlc && shared.length !== 200) throw new Error('Install the 200 official Ranker actors first.')
const roles = stable ? ['characters'] as const : universe.slug === 'cyberpunk' ? ['characters', 'bosses', 'lieutenants'] as const
  : ['characters'] as const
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
  const roster = stable ? shared : entries(mounts, universe, role)
  if (!roster.length || (!stable && role === 'characters' && roster.filter(entry => isLegacyRoleTier(entry.tier)).length !== 50)) throw new Error('Prepare the cast before the category folders.')
  for (const [key, { label, kind }] of Object.entries(config) as [ArtCategory, typeof artCategories[ArtCategory]][]) {
    const folder = rosterPath(authoring, universe.slug, ...(role === 'characters' ? [] : roleAlbumFolders(universe, role)), categoryFolder(key))
    create(join(folder, 'approved', 'manifest.json'), JSON.stringify({ collection: label, category: key, album: role, assets: [] }, null, 2) + '\n')
    const subjects = stable ? shared.map(actor => categoryEntry(mounts, universe, actor.album === 'franchise' ? 'characters' : actor.album, actor, key))
      : entries(mounts, universe, role, key)
    for (const character of subjects) {
      const file = join(character.folder, 'brief.md')
      const source = relative(character.folder, join(character.referenceFolder!, 'character.json')).split(sep).join('/')
      const referenceWorld = 'Farm'
      const spriteGuide = 'farm-character-sprites'
      create(file, `# ${character.name}\n\n${label} · ${character.tier}\n\n[Identity and ${key === 'character-sprites' ? referenceWorld + ' references' : 'baseline'}](${source})\n\nSave new art in v001/, v002/, and subsequent studies. ` +
        `Use ${kind === 'splash' ? 'assets' : 'fullBodyAssets'} in the version manifest and record exact owner approval before publishing.\n` +
        (key === 'character-sprites' ? `\nUse the character’s existing owner-approved ${referenceWorld} art as references; keep native PNG sprite images or sheets in this collection. Preserve transparency, dimensions and exact hashes. Record the sprite pose, direction and frame layout in the study before review; empty templates do not approve a style, animation set or frame size. Do not put sprite sheets in the wardrobe or splash manifests. Read docs/${spriteGuide}.md in the Art repo before authoring or publishing.\n` : ''))
      if (key === 'character-sprites') {
        create(join(character.folder, 'active-study.json'), JSON.stringify({ character: character.name, activeVersion: 'v001', ownerApproved: false }, null, 2) + '\n')
        create(join(character.folder, 'v001', 'manifest.json'), JSON.stringify({ schemaVersion: 1, category: key, characterNames: { [character.key]: character.name }, fullBodyAssets: [] }, null, 2) + '\n')
      }
    }
  }
}
console.log(`${Object.keys(config).length} additional collections per album across ${roles.length} ${universe.title} album types. ${created} files ${check ? 'missing' : dryRun ? 'to create' : 'created'}.`)
if (check && created) throw new Error('Category preparation is incomplete; run the category preparation command without --check.')
