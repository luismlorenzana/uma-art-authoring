import type { ArtType, Universe } from './gallery-data.js'

export { universeFolders as artWorlds } from './workspace-layout.mjs'
import { universeFolders } from './workspace-layout.mjs'
export const artRoles = [
  { slug: 'uma', label: 'Uma', type: 'characters' },
  { slug: 'human', label: 'Human', type: 'bosses' },
  { slug: 'elf', label: 'Elf', type: 'elves' },
  { slug: 'devil', label: 'Devil', type: 'tieflings' },
  { slug: 'angel', label: 'Angel', type: 'aasimar' },
] as const satisfies readonly { slug: string; label: string; type: ArtType }[]

export const artRoleOf = (type: ArtType) => artRoles.find(role => role.type === type)
export const worldSlug = (world: Universe) => universeFolders[world.slug]
export const artSection = (section: string) => ({
  art: 'base-art', splash: 'splash-art', 'character-sprites': 'sprites', 'combat-sprites': 'sprites', 'duo-splash': 'duos',
} as Record<string, string>)[section] ?? section

export function nativeSection(world: Universe, section: string) {
  if (section === 'sprites') return world.slug === 'cyberpunk' ? 'combat-sprites' : 'character-sprites'
  return ({ 'base-art': 'art', 'splash-art': 'splash', duos: 'duo-splash' } as Record<string, string>)[section] ?? section
}
