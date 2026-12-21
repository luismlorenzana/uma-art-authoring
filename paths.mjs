import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { authoringWorkspace } from './src/workspace-layout.mjs'

export const root = dirname(fileURLToPath(import.meta.url))
function sharedCheckout() {
  const gitFile = join(root, '.git')
  if (!existsSync(gitFile) || !statSync(gitFile).isFile()) return root
  const pointer = /^gitdir: (.+)$/m.exec(readFileSync(gitFile, 'utf8'))?.[1]?.trim()
  if (!pointer) return root
  const linked = resolve(root, pointer)
  const commonFile = join(linked, 'commondir')
  if (!existsSync(commonFile)) return root
  const checkout = dirname(resolve(linked, readFileSync(commonFile, 'utf8').trim()))
  return existsSync(join(checkout, 'content')) ? checkout : root
}
const shared = sharedCheckout()
export const platform = resolve(process.env.UMA_PLATFORM_ROOT ?? join(shared, '../uma-platform'))
export const content = resolve(process.env.UMA_ART_CONTENT ?? join(existsSync(join(root, 'content')) ? root : shared, 'content'))
export const authoring = resolve(process.env.UNIVERSES_DIR ?? authoringWorkspace(content))
export const platformContent = resolve(process.env.UMA_CONTENT_DIR ?? join(platform, 'content'))
export const SITE = 'https://uma-platform.web.app/art'
