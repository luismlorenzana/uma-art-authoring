// Copy only published standard content. There is no private bucket or private path input to this exporter.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportFarmSplashSeed, farmSplashSeedPlan } from './farm-private-seed.js'
import { gcloudCommand } from './lib.js'
import { contentDestination, fail, inside, jsonFile, list, row } from './private-art.js'

const MASTER = 'gs://uma-platform-master-data'
const dataPath = /^data\/(art|characters)\.[a-f0-9]{16}\.json$/
const albumPath = /^art\/illustrations\/[a-z0-9-]+\.[a-f0-9]{16}\.json$/
const splashPath = /^art\/illustrations\/[a-z0-9-]+\.[a-f0-9]{16}\.webp$/

function storage(args: string[], input?: string): string {
  const command = gcloudCommand(['storage', ...args, '--quiet'])
  try {
    return execFileSync(command.file, command.args, {
      input, shell: command.shell, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: 'uma-rpg' },
    })
  } catch { return fail('STANDARD_MASTER_DOWNLOAD_FAILED') }
}

export function exportLiveFarmSplashSeed(content: string, destination: string, expectedVersion?: string, actor?: string) {
  const out = contentDestination(content, destination)
  if (existsSync(out)) fail('OUTPUT_ALREADY_EXISTS')
  const channel = row(JSON.parse(storage(['cat', `${MASTER}/channels/v1/latest.json`])))
  const version = channel.version
  if (typeof version !== 'string' || !/^[a-f0-9]{12}$/.test(version) || (expectedVersion && expectedVersion !== version)) fail('FARM_RELEASE_VERSION_MISMATCH')
  const manifestText = storage(['cat', `${MASTER}/manifests/v1/${version}.json`])
  const manifest = row(JSON.parse(manifestText))
  if (manifest.version !== version) fail('FARM_RELEASE_VERSION_MISMATCH')
  const releasePaths = new Set(list(manifest.files).map(value => row(value).path))
  const stagingRoot = realpathSync(tmpdir())
  const stage = realpathSync(mkdtempSync(join(stagingRoot, 'farm-normal-splashes-')))
  const copy = (paths: unknown[], allow: RegExp, folder: string) => {
    if (!paths.every((path): path is string => typeof path === 'string' && allow.test(path) && releasePaths.has(path))) fail('INVALID_STANDARD_MASTER_PATH')
    if (!paths.length) return
    const dir = join(stage, folder)
    mkdirSync(dir, { recursive: true })
    const urls = [...new Set(paths)].map(path => `${MASTER}/files/${path}`)
    storage(['cp', '-I', dir], urls.join('\n') + '\n')
  }
  try {
    const manifestPath = join(stage, 'manifest.json')
    writeFileSync(manifestPath, manifestText)
    copy([manifest.art, row(manifest.sets).characters], dataPath, 'data')
    const albums = row(row(jsonFile(join(stage, String(manifest.art)))).illustrations)
    copy(Object.values(albums), albumPath, 'art/illustrations')
    const { rows } = farmSplashSeedPlan(stage, version, actor)
    copy(rows.map(row => row.path), splashPath, 'art/illustrations')
    return exportFarmSplashSeed(content, stage, out, version, actor)
  } finally {
    if (stage !== stagingRoot && inside(stagingRoot, stage) && realpathSync(stage) === stage) rmSync(stage, { recursive: true, force: true })
  }
}
