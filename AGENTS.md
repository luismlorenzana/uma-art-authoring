# Agent boundaries

Work on code, generic documentation and invented fixtures. All real art, cast registries, approvals and generated
packages stay under ignored `content/`. No real character names, art, prompts or story text go in commits.

## Where this fits

The private uma-platform repo maps the whole workspace: every repo, path, session and release route. In a sibling checkout,
start at `../uma-platform/docs/ecosystem/README.md`; this repo's page is `../uma-platform/docs/ecosystem/art-authoring.md`.

## Original Uma authoring

The owner ideates each character and develops her with the Uma team. Start with the private sibling `uma-canon` workspace,
the [adult Heroine roster](http://127.0.0.1:4328/#/roster) (canon viewer) and the owner’s design brief. Build adult faces, silhouettes, wardrobes and motifs
for Uma. For revisions or cross-world continuity, pin an approved Uma original that meets the brief.
If a character has no approved Uma design, begin a new concept study. Record the soul ID, creative
choices and Uma reference roles in the ignored study record.

## Authoring layout

Read the [shared workflow](docs/workflows/authoring.md) and the applicable universe guide.
Use `content/<game>/roster/actors/<actor-id>/` for character studies, `content/<game>/enemies/` for the separate
Ranker enemy board, and `content/<game>/work/` for shared production. Start with `roster/ranker/official-checklist.md`
or `roster/ranker/dlc-checklist.md`. Check `roster/ranker/character-index.json` and the actor's stable ID before authoring.
Shared role approval manifests live with their publication collections. Actor studies stay in their stable ID folder.
Use `work/outfit-reviews/` for shared outfit reviews. Completed audits and retired batches are under `archive/`.
Existing local gallery review URLs resolve to the canonical roster.

## Canon group authoring

Use the shared Art Authoring checkout and the Local Art Gallery on port 4323. Read
[Farm](docs/workflows/uma-farm.md), [Cyberpunk](docs/workflows/uma-cyberpunk.md), or [Quest](docs/workflows/uma-quest.md)
before starting an art batch. Use the canon group, Tier 1–4 slot and soul ID from Platform's neutral roster. An official character's gallery album should open under her canon name. Author from the approved baseline for that game's universe and preserve the existing files and their approval references. Read the current canon for character facts and original design direction.

Farm Spring, Summer, Fall and Winter share `VAR01`–`VAR10` by within-tier spot on every board. Use the
[seasonal authoring workflow](docs/farm-seasonal-authoring.md) and the ignored pinned lineup for new work.

For facial expressions in every game, use the [Face-relative Balanced emote workflow](docs/workflows/face-emotes.md).
Render a complete ImageGen PNG for every character, outfit and expression. The target outfit's Neutral sets likeness and framing.

## Owner-private variants: mandatory for every agent

- Never open, view, render, describe, OCR, thumbnail, attach, search, scan or extract metadata/text from owner-private
  images, prompts, edit instructions, generation histories, owner approval documents or related creative material.
  Do not inspect the previous personal studio. Do not request private examples, screenshots or prompts.
- This applies across local files, archives, caches, cloud storage, URLs, browser views and other repositories.
  Reserved paths include `owner-private/`, `owner-only/`, `private-variants/`, `private-art-outbox/`, `art-private/`
  and files containing `.private.`. Never recursively search or index these paths, even when debugging.
- Only `pnpm private-art prepare`, `export`, `check` and `publish` are agent-safe. Prepare/export read normal approved
  references only. Check/publish may machine-parse strict technical IDs/paths/checksums and transfer approved files
  opaquely; never return their bytes, documents, previews or embedded metadata to an agent. Use count-only output.
  Publish only on the owner's instruction. Do not replace this with ad hoc inspection, scripts or folder uploads.
- Never run `private-art:owner` or open the owner-only comparison album on actual owner data. The owner alone runs
  it on the Mac. Synthetic tests may use
  invented image bytes and approval documents; real private material must never be a fixture.
- The normal gallery, normal publisher, story sandbox, search and generated contact sheets must exclude private
  variants. Keep browser/game private mode off during agent work. Never open private asset URLs to verify delivery;
  verify only through the count-only publisher and normal storage object metadata.
- Prompts, editing notes and actual approvals remain owner-only on the Mac. Private output PNGs go only to their
  ignored outbox and separate cloud prefix. They never go in git, agent logs, chats, regular galleries or story files.

These are agent conduct rules, not OS access controls or encryption. Do not claim another same-user process is
technically prevented from reading files. The owner chose this simpler workflow without an unlock key.
Read `docs/private-art-variants.md` for commands and preserve normal IDs and approvals.
