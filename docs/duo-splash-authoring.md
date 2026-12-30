# Duo Splash Art (retired)

This historical study is closed. The [current album workflow](workflows/local-albums.md) supersedes the commands and selection instructions below. Preserve existing source files and technical provenance.

The local Gallery uses the existing ranked cast and authored pair assignments. Run `pnpm duos --all` to prepare the
private workspace, or choose `farm-life` or `cyberpunk`. `--dry-run` lists the number of metadata changes; `--check`
validates that the saved roster and pairing records match their sources. The command never copies images or replaces
existing art manifests.

Farm reads its authorized household assignments and the neutral canon placement order. Run the preparation command against the local workspace to resolve current identities and pairs.

The Farm universe has a Duos menu for the 50 household participants. Their membership comes from the household assignments. It references the existing local square profile
library, then the existing local Platform release's profile files when a mirror file is missing. Set
`UMA_PROFILE_RELEASE_DIR` to override that release folder. An approved authored look is the fallback when a profile is unavailable; a missing authored image remains
an empty slot. Both participants' albums show the pair in their Duo Splash Art tab.

Use Ranker order for the active Farm participants. Keep a participant with an established pair in the
duo album when the character moves to a DLC tier or Unranked. The pairing register sets membership.

## Authoring one shared image

The workspace is `content/<game>/roster/categories/duo-splash/`:

- `roster.json` holds members and canonical pairs. Farm pair keys follow the household's canonical two-ID key.
- `pairs/<pair-id>/pair.json` identifies the two participants and the character that carries the published record.
- `pairs/<pair-id>/manifest.json` starts with an empty `assets` list. It can hold a promoted selection.
- `pairs/<pair-id>/v001/`, subsequent versions, and `active-study.json` use the existing owner-approved study workflow.

Save the native duo PNG once under its pair folder. Both Farm participants' albums reference that same image.
The three cards in a Farm character's album are her three distinct partners. They do not require three copies of
each pair's image. Revisions use fresh version paths and preserve earlier files and approval evidence.

A version manifest has `assets`, each with a unique scene `id`, `title`, relative PNG `image`, `width`, `height`,
SHA-256 and `approval: { status: "approved", by: "owner", on: "YYYY-MM-DD" }` after the exact owner verdict.
Keep exact prompts, ordered input roles and hashes, native output hashes and approval wording beside the study.
Use each participant's own approved references. Profile cards supply navigation; they do not approve an image or
replace the established outfit, likeness, composition and review standards.
For Farm duos, apply the [camera gaze check](farm-character-authoring.md#camera-gaze-in-every-splash) to both
participants in the prompt and in the saved splash.

Set `active-study.json` to the exact approved `activeVersion` with `ownerApproved: true` to publish a version.
Keep that pointer on the approved selection while developing a correction. A promoted root manifest can also hold
the approved selection. Empty pair templates have no approval and contain no generated art.

## Publishing

Use the existing scoped publisher, for example:

```text
pnpm run publish uma-farm --category duo-splash --only pilot-one --dry-run
```

`--only` accepts a character key, cast ID, pair ID or published image ID. Selecting either Farm participant selects
the same canonical asset. A published record has `kind: "splash"`, `category: "duo-splash"`, and a `duo` object with
the pair ID and both participants. It has one hash-named PNG and one index record. Character Art projects the record
onto both identities, including distinct outfit identities.

The publisher checks exact owner approval, date, PNG hash and dimensions. Damaged local files preserve a prior
published selection. Pairs held on another machine remain published. The private index and local mirror use the
existing files-first, generation-checked index update. Remove `--dry-run` only on the owner's publishing instruction.

This category publishes to private Platform Character Art. It has no automatic Farm master-scene or Cyberpunk
`looks` release hook: those game consumers have separate bindings. The pair and participant metadata is the stable
contract for game use. Authoring, approval and a successful Platform publish remain distinct states.
