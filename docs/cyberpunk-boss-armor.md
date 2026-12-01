# Cyberpunk boss armor authoring

Use the private [armor workflow](../content/authoring/character-universes/cyberpunk/enemies/armor-workflow-v001/README.md)
for the approved reference images, hash pins, reusable prompts, subject profile and study template.
The private workspace is `content/authoring/character-universes/cyberpunk/enemies/`.

## Resolve the subject

Read the private handoff and the subject's cast-folder `character.json`. Resolve her current
`combat-station` approval by `unitId` in `enemies/approved/manifest.json`. Verify its shared `base` kind,
the exact owner approval and the actual PNG bytes. Check the current head selection
in `combat-station-standard/head-identity-standard.json`.

The current approved pilot supplies likeness, head accessories, personal palette and badge.
The armor masters supply construction and framing. Record the cast faction from `character.json`
separately from the existing album grouping key used by her approved pilot.

## Author the sequence

| Stage | Image 1 | Image 2 | Output |
| --- | --- | --- | --- |
| Space body armor | Pinned shared body armor | Subject's current approved pilot | `space-body-armor`, 1024 × 1536 RGBA |
| Full combat armor | Pinned shared dragon combat armor | Subject's approved body armor | `full-combat-armor`, 1536 × 1024 RGBA |
| Helmeted full combat armor | Pinned shared helmeted armor | Subject's approved full combat armor | `helmeted-full-combat-armor`, 1536 × 1024 RGBA |

Use built-in image generation and preserve the generated PNG bytes. Each stage uses its own
geometry master first. Expand the corresponding private prompt with the subject's approved colors
and insignia. Existing versions keep their recorded approvals. A new likeness or badge adaptation
gets a fresh study and its own owner verdict.

Keep the shared plate boundaries, modular mounts and armor proportions. Full combat armor uses
the same rear-mounted dragon wings, hinge collars, weapon rails, heavy tail segments and tail curve
for every boss. The sealed helmet uses the same two broad inward-curving armored horns, narrow
V visor, pointed cheeks, chin and collar connection. All character hair is enclosed in helmeted art.

The pilot's roomier frame governs pilot authoring. Match each armor stage to its own pinned
canvas and composition, using the subject's current pilot for identity and palette.

## Save and review

Use the next unused `v00N/` inside the subject's boss cast folder,
`cast/tier-<n>/<NN>-<uma>/<boss>/`. Save the unchanged PNG, exact expanded prompt, ordered input
paths and SHA-256 hashes, output hash, dimensions, owner request, and review notes. Input paths
in the study manifest are relative to that study folder.

Compare the subject with the same-stage master and her approved preceding stage. Review likeness
and current head accessories for unhelmeted armor, palette zoning, the centered chest-diamond mark,
body and equipment contours, and framing. Keep the closed chest diamond and modular sockets legible.
For the helmet, inspect the complete silhouette for stray hair and check both horn profiles.

Inspect transparency on both a light and a dark flat background. Check the spaces around the
horns, shoulders, arms, legs, wings and inside the tail curve. Record measurable alpha residue and
distinguish faint isolated pixels from visible haze, glow or cast shadows. Respect an existing owner
verdict on native pixel noise. Use a focused new ImageGen revision for visible rendering defects.

## Approval and albums

Record the owner's exact words, date, version scope and exact PNG hash. Promote an approved
armor image byte for byte into `enemies/approved/` as `kind: "combat"` with its source study. Keep the existing
album grouping key so it appears beside that boss's pilot suit. Replacement approvals use a fresh
filename and retain the earlier entry in `previousAssets`.

The Bosses album shows the pilot base once and groups armor under Combat.

After an authorized album update, run `pnpm albums cyberpunk`, then `pnpm albums cyberpunk --check`.
Verify the subject's local character page and update the private handoff with the exact selection
and next concrete step. Claude handles publication and publication flags on the owner's instruction.

Keep subject names, original images, prompts, reference inventories, profiles, manifests and exact
verdicts under ignored `content/`. Generic workflow guidance belongs in this document.

## Boss armor portraits

Start from the current approved armor PNGs and the [Cyberpunk facial-expression workflow](../README.md#cyberpunk-facial-expression-workflow).
Use the active outfit standard for exact expression tags. Space-combat body armor uses a literal neutral
crop. Full dragon armor uses Neutral, Determined, Angry, Relieved, Stern, Guarded, Defiant, Startled,
and Distant. The sealed helmet uses its approved neutral art.

Measure one neutral crop and one integer face placement on the full armor. Compare facial scale, head
angle, and fringe occlusion with the approved combat-station face before reusing a layer. Reuse its exact
bytes when the fit works. When the fit fails, author the required layers on a literal crop from the
approved full armor and record their outfit scope as `["full-combat-armor"]`. Preserve the source
scale, and use the same measured placement for every edited state on that outfit.

Review an expression sheet and a small dialogue-scale sample. Verify the source crop, mask alpha,
placement and composited state hashes. Freeze the exact selection and record the owner’s verdict before
adding the approved outfits with the local portrait promoter’s `--add-outfits` mode. The portrait recipe
gates each expression by character, outfit, and approved face hash.
