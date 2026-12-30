# Cyberpunk complete sprites (retired)

This historical study is closed. The [current album workflow](workflows/local-albums.md) supersedes the commands and selection instructions below. Preserve existing source files and technical provenance.

Combat Sprites albums present approved loadouts and motion. They are not image galleries. The primary view is a
sprite player with loadout, facing, action, native-size, speed and frame controls. Approved static poses have a
four-quarter pose viewer with no invented animation. Native sources, contact sheets and bundle downloads belong
in the collapsed source/export sections or the standalone review package.

This guide covers Combat Sprites for every character on the five boards and for original characters. Farm Character Sprites have their
own [workflow](farm-character-sprites.md). Historical layered bundles remain readable for compatibility; they do
not establish the production rules for new Cyberpunk work. The sprite
albums are under `content/uma-cyberpunk/roster/`. Save shared batch review material under `content/uma-cyberpunk/work/`.

## Authoring contract

1. Read the private handoff, current art-kit direction, actor identity and approved references. Check the actor's
   approved Body Armor and assigned loadout against the current approved sprite template before drawing poses.
   For compatible variants, including the scoped rifle and the standard winged-armor loadouts, start with the
   [palette batch](#compatible-palette-batches) and review the complete animation. For a new sprite body or armor
   silhouette, establish the unarmed base before the equipped poses and motion. For new equipment or motion on a
   proven body, start with the affected fit or poses. Each new export needs its own approval.
2. Author a complete character and its fixed equipment in every cel. Do not assemble modular body/gear layers,
   re-pose parts procedurally, mirror a front cel into a rear view, or use a translated still as a walk cycle.
   A different weapon/loadout needs its own complete set. The current kit has the six loadouts
   listed below. Check the actual assigned gear rather than assuming every actor is compatible.
3. Use `front-left`, `front-right`, `rear-left`, `rear-right`. Keep the orthographic camera at the approved
   45-degree azimuth and 35-degree elevation. Pure side profiles, straight front/back and extra directions are
   separate scope decisions. Rear poses must show the correct body direction, appendage attachment and occlusion.
4. Keep the approved standing-body scale. The current target is 64 pixels, and 68 for the winged-armor sprites and
   large originals; verify the actor's approved measurement. Ears, hair, wings and weapons do not define body height.
   Current native cells are 192×192 with root `[96,184]`. Use one calibrated draw scale through the poses of a
   source family. A crouch or fallen pose becomes shorter; never normalize each silhouette to standing height.
   Fallen cels retain a projected ground-support root rather than claiming that their pelvis is a planted foot.
5. Preserve approved likeness, opaque clothing coverage, material ramps, insignia and weapon design. Both hands
   contact a two-handed hilt/grip correctly. Wings attach to the upper back and overlap the body naturally.
   Winged-armor sprites retain the dragon wings and omit the armored dragon tail, including when the approved armor
   illustration shows it. For natural tails, follow the approved sprite silhouette and its occlusion. Do not expose
   every limb, grip or attachment just to prove it exists. Do not transfer another identity's appendages or equipment
   into a reference-based study.
6. New geometry and pose changes use authored whole-character raster sources. Preserve the native generated PNG,
   exact prompt, ordered reference roles and SHA-256 pins. Export code crops, registers, resamples, palette-maps
   and packs those cels; it does not paint anatomy or create procedural replacement animation.

The baseline actions are `idle`, `walk`, `settle`, `attack`, `hurt`, `rig-break`, `down`, in all four views. Their
names are a runtime interface; an unarmored character can depict stagger/collapse for the `rig-break` action.
The current full template has thirteen authored keys per view, 52 cels and two pages. Counts are not a substitute
for distinct readable motion. Static approvals remain static; do not manufacture one-frame action clips to make
an unfinished set appear complete.

Keep flavor variants simple. A laser's focused/area flavor does not add colors or animations without a new brief.
Author a grounded contact and an actual passing phase for each lead leg. Check the last-to-first loop as carefully
as the middle. Keep blade size, grips, appendage volume and head-to-body proportions coherent across source sheets.

The current kit's equipment slots are:

| Sprite body | Complete loadouts |
| --- | --- |
| Standard | Scoped two-handed laser rifle |
| Winged armor | Two-handed blade; two-handed impact hammer, one weapon per set |
| Plate armor | Sniper rifle + twin shoulder cannons; longer sword + Tower shield; one-handed medic gun + marked medic backpack |

Match weapon materials and colors to the approved actor palette. Preserve approved Back gear and healing marks;
do not invent an extra visible mount or appendage. Keep floor, environment and cast/contact shadows out of the
transparent cel; inspect those shadows in the tactics renderer with the same animated pose.

## Bundle and review

The runtime contract is `schemaVersion: 2`, `kind: "complete-character-animation-bundle"`:

- `character` is the canonical album key; `version` is a fresh `vNNN` revision.
- `wholeCharacterCelsOnly: true`, `modularLayers: false`.
- `cell`, `foot`, `figureHeight`, `reviewHeight` and the four ordered `views` preserve the approved registration.
- `pages` contains PNG paths, exact SHA-256, bytes and dimensions.
- Each `set` is one fixed loadout. Each facing maps cel IDs to one complete page rectangle plus its native cel
  file and hash. Do not swap weapon parts in the player.
- Each clip declares frame IDs, integer millisecond durations, loop behavior and contact/event cues. `durationMs`
  is the sum of frame durations; each event's `atMs` is the sum before its referenced frame.

Keep the role, form, outfit/board IDs and actual equipment/story-role bindings in the accompanying placement and
provenance records. Each identity has one album. Original actors keep their namespaced
identity. Store it with the native collection.

Return editable native sources, frozen prompts/references, reproducible export settings, transparent PNG cels and
atlases, `bundle.json`, `asset-placements.json`, exact file/page hashes and board-size contact sheets. Preserve
source alpha. Current exports use whole-cel Lanczos3 reduction, an explicitly recorded alpha cutoff and approved
palette mapping without dithering. Document different approved export settings rather than silently changing them.
GIFs and enlarged sheets are review derivatives, not runtime masters.

Review actual playback at campaign size beside the approved references. Inspect every facing and action,
grips, appendage clearance, ground contact, target rings, cover and matching animated shadows. Validate alpha,
dimensions, atlas rectangles, root stability, hashes, clip boundaries, one-shot holds and event timing. For a small
correction, preserve unaffected PNGs and timing exactly and verify that claim with hashes.

```pwsh
node --import tsx src/check-combat-sprites.ts <draft-version-folder>
```

## Compatible palette batches

For the standard winged armor, use the approved Great Blade and Impact Hammer animation templates when the sprite body,
head silhouette, wings and equipment fit. Exclude the illustrated armored tail from the sprite compatibility check.
Compatible characters go straight to palette export and complete-animation review.

The game handoff's complete-animation recolor exporter is for approved templates with the same body, head silhouette,
appendages, visible gear, hand contacts, pivot and animation set. Map the full material highlight-to-shadow ramps.
Pin the actor's approved armor reference and the template bundle, placements and material masks. Check that the
reference samples land on the intended materials, especially when neighboring armor panels use different colors.
Use hash-pinned, same-size black/white atlas masks when a source color is shared with protected insignia, visor
or weapon details. White allows edits; with a mask list, omitted pages retain their source colors. Geometry, gear
or pose gaps need their own source art. A palette substitution cannot supply a missing fitting or silhouette.
Review each palette at board size in all four views and inspect mask boundaries. Verify that the recolor preserves
alpha, cel rectangles, foot anchors, frame timing and events. Each actor gets its own versioned bundle, canonical
album binding and exact export hashes. Recolors stay draft until the selected exports are approved.

## Approve and register

Drafts stay in `pre-review` or another private draft folder. Keep the approved album selection while authoring.
An owner verdict applies to the exact reviewed exports. Do not rewrite the reviewed draft's metadata to pretend
it was already approved; record a sidecar and create a fresh approved album container with unchanged cel/atlas
bytes and clip timing.

Use the reusable registration command with a private recipe containing the actual verdict and pinned source:

```json
{
  "schemaVersion": 1,
  "reviewed": {
    "directory": "../pre-review/example-v002",
    "bundleSha256": "<64 hexadecimal characters>",
    "placementsSha256": "<64 hexadecimal characters>",
    "receipt": { "file": "receipt.json", "sha256": "<64 hexadecimal characters>" }
  },
  "album": { "directory": "../categories/combat-sprites", "character": "original-example-actor", "version": "v003" },
  "owner": { "statement": "The owner's exact approval", "date": "2026-01-01", "timeZone": "UTC" },
  "bindings": { "form": "standard", "equipment": "assigned-weapon" }
}
```

```pwsh
node --import tsx tools/approve-complete-sprite-album.ts <private-recipe.json> --dry-run
node --import tsx tools/approve-complete-sprite-album.ts <private-recipe.json>
```

Paths resolve beside the recipe. The command requires a fresh version, verifies the runtime schema and all source
pins/native cels/pages before writing, preserves source exports, writes the owner receipt and a new exact
`approval.json` with scope `complete-sprite-art-and-album`, and activates `active-bundle.json` only after verification.
The approval pins the new album's bundle, placements and every atlas. It does not publish to Platform or the game.
`fullBodyAssets` is empty for the playable animation entry; do not add a card per cel, sheet or painting.

Approved static studies can retain `active-study.json` and an explicit `manifest.staticBundle: "bundle.json"`.
The static reader accepts the existing complete-static kinds, checks canonical identity/version, four views,
standing-body scale, cell/pivot, atlas/native hashes and a per-view owner-approved `nativeCel`/`nativeCelSha256`
manifest record. It never infers a cel from filenames or source illustrations. Static poses are shown with pose
and facing controls, with no fake motion. Older `fullBodyAssets` remain accessible as collapsed source links.

After registration, open the actual album and test loadout/facing/action selection, playback, frame stepping,
native scale and downloads. A correct private review page alone does not prove album playback is wired.
