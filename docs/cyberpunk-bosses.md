# Cyberpunk boss authoring

Open the [Bosses album](http://127.0.0.1:4323/gallery/cyberpunk/bosses) and select the boss by tier.
Her album has Character Art, Facial Expressions, Splash Art and Combat Sprites.
Existing Boss Ally links open the matching Bosses page and retain the selected tab.

## Where to save work

Paths below are relative to `content/uma-cyberpunk/roster/`.

| Work | Location |
| --- | --- |
| Identity, references, pilot and combat studies | `actors/<actor-id>/` |
| Off-duty studies | `actors/<actor-id>/off-duty/` |
| Approved wardrobe | `guest-cast/approved/manifest.json` |
| Facial expressions | `actors/<actor-id>/dialogue-portraits/emotes/index.json` |
| Approved splashes | `guest-cast/splash-art/manifest.json` |
| Combat sprite studies | `actors/<actor-id>/categories/combat-sprites/` |
| Approved sprite stills | `guest-cast/categories/combat-sprites/approved/manifest.json` |
| Off-duty standards and handoff | `guest-cast/off-duty/` |

Use the cast record's `id` as `unitId` on approved rows. Save versioned PNGs, exact prompts, source hashes,
and explicit owner approvals. A wardrobe row carries `kind: "base"` for the shared pilot, `kind: "combat"`
for armor or combat attire, or `kind: "casual"` for off-duty clothing. Keep the published asset ID and
look key when replacing a look. Use a fresh image filename and preserve the earlier row in `previousAssets`.
The existing enemy publisher translates these kinds to the existing Platform index contract.

The gallery reads a generated cast roster so it can open the Bosses list without loading each identity file separately.
`pnpm ranker:albums --universe cyberpunk` updates the roster from the current Ranker export. Use `pnpm cast uma-cyberpunk --index-only` after
editing cast identities locally to refresh the gallery roster from the existing files.

Combat sprite studies can use `off-duty/vNNN/` under the same unit folder when their art differs by role.
If both lanes have approved structured bundles, the gallery shows one player for a matching bundle or a selector
for distinct bundles. Keep each bundle's approval sidecar and pinned texture paths with its version.

The [Combat Sprites workflow](cyberpunk-combat-sprites.md#compatible-palette-batches) uses the winged Boss silhouette
with the armored dragon tail omitted. For compatible standard Boss loadouts, start with a recolor of the existing
complete animations.

External splash studies live under `content/uma-cyberpunk/work/splash-art/bosses/`.

## Off-duty wardrobe and splashes

Check the approved wardrobe, facial expressions and splash coverage by `unitId` at each batch handoff.
The [boss outfit workflow](../README.md#cyberpunk-boss-outfit-workflow) covers four off-duty front views for each
boss: Reform, regular Quarters, Deep-V dress and jacket, and the open-zip biker suit with racing jacket.

For the [ten-scene catalog](cyberpunk-character-splash-art.md#additional-scene-catalogs), approve each required
outfit and the actor’s face emote set before generating scenes. S01–S04 Spa Recovery use Reform,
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

## Roster paths and saved reviews

Human and Lieutenant studies live under `content/uma-cyberpunk/roster/actors/<actor-id>/`. The Local Art Gallery
redirects saved review links to their current paths and resolves older media URLs. Use the current paths
in the table for new work. The retired casual collection remains in the guest-cast folder as study history.

After updating the roster, verify Duo Splash metadata with `pnpm duos uma-cyberpunk --check` and review pages
with `pnpm albums uma-cyberpunk --check`.
