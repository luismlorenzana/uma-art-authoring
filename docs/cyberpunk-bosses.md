# Cyberpunk boss authoring

Open the [Bosses album](http://127.0.0.1:4323/gallery/cyberpunk/bosses) and select the boss by tier.
Her album has Character Art, Facial Expressions, Splash Art and Combat Sprites.
Existing Boss Ally links open the matching Bosses page and retain the selected tab.

## Where to save work

Paths below are relative to `content/authoring/character-universes/cyberpunk/`.

| Work | Location |
| --- | --- |
| Identity, references, pilot and combat studies | `enemies/cast/tier-<n>/<NN>-<crew>/<boss>/` |
| Off-duty studies | `enemies/cast/tier-<n>/<NN>-<crew>/<boss>/off-duty/` |
| Approved wardrobe | `enemies/approved/manifest.json` |
| Facial expressions | `dialogue-portraits/manifest.json` |
| Approved splashes | `enemies/splash-art/manifest.json` |
| Combat sprite studies | `enemies/categories/combat-sprites/characters/<unit-id>/` |
| Approved sprite stills | `enemies/categories/combat-sprites/approved/manifest.json` |
| Off-duty standards and handoff | `enemies/off-duty/` |

Use the cast record's `id` as `unitId` on approved rows. Save versioned PNGs, exact prompts, source hashes,
and explicit owner approvals. A wardrobe row carries `kind: "base"` for the shared pilot, `kind: "combat"`
for armor or combat attire, or `kind: "casual"` for off-duty clothing. Keep the published asset ID and
look key when replacing a look. Use a fresh image filename and preserve the earlier row in `previousAssets`.
The existing enemy publisher translates these kinds to the existing Platform index contract.

The gallery reads a generated cast roster so it can open the Bosses list without loading each identity file separately.
`pnpm cast cyberpunk` updates the roster after syncing with the Ranker. Use `pnpm cast cyberpunk --index-only` after
editing cast identities locally to refresh the gallery roster from the existing files.

Combat sprite studies can use `off-duty/vNNN/` under the same unit folder when their art differs by role.
If both lanes have approved structured bundles, the gallery shows one player for a matching bundle or a selector
for distinct bundles. Keep each bundle's approval sidecar and pinned texture paths with its version.

The [Combat Sprites workflow](cyberpunk-combat-sprites.md#compatible-palette-batches) uses the winged Boss silhouette
with the armored dragon tail omitted. For compatible standard Boss loadouts, start with a recolor of the existing
complete animations.

External splash studies live under `content/authoring/splash-art/cyberpunk/bosses/`.

## Off-duty wardrobe and splashes

Check the approved wardrobe, facial expressions and splash coverage by `unitId` at each batch handoff.
The [boss outfit workflow](../README.md#cyberpunk-boss-outfit-workflow) covers four off-duty front views for each
boss: Reform, regular Quarters, Deep-V dress and jacket, and the open-zip biker suit with racing jacket.

For the [ten-scene catalog](cyberpunk-character-splash-art.md#additional-scene-catalogs), approve each required
outfit and its expression-on-outfit references before generating its scenes. S01–S04 Spa Recovery use Reform,
S05–S08 Quarters use regular Quarters, and S09–S10 Motorcycle use the biker outfit. Track these scenes and
S11–S12 in the same Bosses album.

## Ship-combat splashes

Use the [Boss Enemy ship-combat recipe](cyberpunk-character-splash-art.md#boss-enemy-ship-combat) for every S11.
Prepare the boss's own approved Determined expression on her pilot suit. The private standard pins the approved
v006 master for the straight-on frame and compact center joystick mounted close to the pilot on the seat lip.
Save expression preparation and scene generation as separate records. Promote each exact approved render at S11
under its own technical asset ID in the unified splash manifest.

## Special-attack splashes

Use the [Boss Enemy special-attack workflow](cyberpunk-character-splash-art.md#boss-enemy-special-attacks) for the
Great blade charge. The private standard pins the approved Defiant armor base and charge shot, including the low
camera, two-handed grip, full wing and tail silhouette, and soft energy around the blade. Record the weapon aura
hue from the boss's approved color identity and use it for the charge, motes and nearby reflections. Save the
palette source, full-scene prompt, native PNG and exact owner verdict in the boss's versioned special-attack study.

## Existing workspace migration

Run `node tools/migrate-cyberpunk-bosses.mjs` for a read-only plan. Run the same command with `--apply` to move
the existing directories, keep local compatibility links, and write the consolidated manifests. Close active
authoring scripts against the affected folders during the move. The migration checks every source and destination
under the private authoring root and records the original metadata and moves in `enemies/.bosses-migration-v1/`.
If a core move fails, the tool reverses completed steps. If Windows holds open an external splash
study or the historical off-duty packet, its new path links to its current location until the lock clears.
A run after completion verifies the aliases. Run with `--apply` again to retry any locked folders.

Use original links when opening historical reviews. They preserve relative references in the original review files.
Use the paths in the table for new work. For example, `enemies/casual/approved/manifest.json` is the preserved
pre-migration record, and `enemies/approved/manifest.json` is the active record.

After moving a workspace, refresh Cyberpunk Duo metadata with `pnpm duos cyberpunk` and the static reviews with
`pnpm albums cyberpunk`. Verify them with the same commands plus `--check`.
