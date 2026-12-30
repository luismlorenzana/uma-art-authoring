import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { platform } from '../paths.mjs'

/** Read the normal character boards using Platform's scoped storage client. */
export async function platformReader() {
  const { bucketURL, cloudClient, query } = await import(pathToFileURL(join(platform, 'scripts/storage/cloud.mjs')).href)
  const cloud = cloudClient()
  const base = bucketURL('uma-platform-content') + '/o/'
  return (key, binary = false) => cloud(query(base + encodeURIComponent(key), { alt: 'media' }), { binary })
}
