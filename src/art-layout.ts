import type { Universe } from './gallery-data.js'

export { universeFolders as artWorlds } from './workspace-layout.mjs'
import { universeFolders } from './workspace-layout.mjs'
export const worldSlug = (world: Universe) => universeFolders[world.slug]
export const artSection = (section: string) => ({
  art: 'base-art', splash: 'splash-art',
} as Record<string, string>)[section] ?? section

export function nativeSection(_world: Universe, section: string) {
  return ({ 'base-art': 'art', 'splash-art': 'splash' } as Record<string, string>)[section] ?? section
}
