import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const allowedRoot = new Set(['.gitignore', 'README.md', 'AGENTS.md', 'CLAUDE.md', 'vitest.config.ts', 'docs/private-art-variants.md', 'package.json', 'pnpm-lock.yaml', 'tsconfig.json',
  'paths.mjs', 'workspace.mjs', 'hub.mjs', 'docs/farm-life-publishing.md', 'docs/farm-life-expressions.md', 'docs/duo-splash-authoring.md', 'docs/farm-character-sprites.md', 'docs/original-character-authoring.md', 'docs/cyberpunk-bosses.md', 'check-private.mjs', '.github/workflows/ci.yml', '.claude/launch.json',
  'docs/authoring/farm-life-splash-art/interior-scenes.md',
  'docs/cyberpunk-boss-armor.md',
  'docs/cyberpunk-character-splash-art.md',
  'docs/cyberpunk-combat-sprites.md',
  'docs/cyberpunk-expressions.md',
  'docs/cyberpunk-lieutenant-outfits.md',
  'docs/farm-character-authoring.md',
  'docs/farm-dinner-authoring.md',
  'docs/farm-fall-authoring.md',
  'docs/farm-garden-party-authoring.md',
  'docs/farm-kimono-authoring.md',
  'docs/farm-life-night-wardrobe.md',
  'docs/farm-magical-transformation-authoring.md',
  'docs/farm-seasonal-authoring.md',
  'docs/farm-spring-authoring.md',
  'docs/farm-summer-authoring.md',
  'docs/farm-swimsuit-authoring.md',
  'docs/farm-wedding-authoring.md',
  'docs/farm-winter-authoring.md',
  'docs/farm-work-authoring.md',
  'docs/quest-seasonal-authoring.md',
  'docs/templates/farm-expressions-review.html',
  'docs/templates/farm-review.html',
  'docs/templates/farm-splash-review.html',
  'docs/workflows/character-art-workflow-comparison.md',
  'docs/workflows/portrait-first-expressions.md',
])
const workflow = /^docs\/workflows\/(?:authoring|uma-farm|uma-cyberpunk|uma-quest|face-emotes|profile-crop-expressions)\.md$/
const source = /^(?:src|albums|publishing|quest|farm|cyberpunk|tools)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:m?js|ts|css|html)$/
const forbidden = /(?:^|\/)(?:content|archive|archives|references|drafts|reviews|node_modules|\.cache|dist|coverage)(?:\/|$)/i
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean)
const ownerPrivate = /(?:^|\/)(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|personal-studio|secrets)(?:\/|$)|\.private\.|\.(?:key|pem)$/i
const unexpected = tracked.filter(file => ownerPrivate.test(file) || forbidden.test(file) || (!allowedRoot.has(file) && !workflow.test(file) && !source.test(file)))
if (unexpected.length) {
  console.error('The Git index includes files outside the authoring code allowlist:')
  for (const file of unexpected) console.error('  ' + file)
  process.exitCode = 1
}
