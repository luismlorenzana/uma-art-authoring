# Cyberpunk character splash authoring

Use this after the subject's required wardrobe and expressions are approved. Author the scenes requested by the owner.
The private `content/authoring/character-universes/cyberpunk/splash-workflow-v004/README.md` contains the accepted
examples, exact prompts, hashes, scene index, templates and verifier. The Platform character packet links here.

## Crew scene sequence

| Group | Scene | Outfit | Starting direction |
| --- | --- | --- | --- |
| 1 | Meeting | Current approved Street | Neutral; nighttime street outing |
| 2 | Battle Station | Approved pilot / ship operating suit | Determined; head-on seated station, two gripped side controls, an unoccupied center control and two footplates |
| 3 | Quarters | Approved Quarters | Front-facing seated-on-bed conversation; Neutral, Tender or Loving |
| 4 | Quarters kneeling | Approved Quarters | Front-facing kneeling on the bed, Loving |
| 5 | Quarters bed | Approved Quarters | Reclining on the bed, overhead camera, Loving, lower spaceship lighting |

Quarters means the seated-on-bed group. Each new subject uses her own identity, adult proportions, wardrobe and expression
references. The private baseline records the currently accepted set. Author only the requested scenes and variants;
reference-image approval does not approve a new subject's render.

## Current IDs and retired scene

| ID | Scene | Expression |
| --- | --- | --- |
| S01 | Meeting | Neutral |
| S02 | Battle Station | Determined |
| S03 | Quarters seated | Neutral |
| S04 | Quarters seated | Tender |
| S05 | Quarters seated | Loving |
| S06 | Quarters kneeling | Loving |
| S07 | Quarters bed, overhead | Loving |

The core crew set has seven scenes. Flustered is retired from splash authoring; keep its original files, verdicts and
selection history outside active albums. This retirement does not remove portrait expressions. The current private
standard includes an owner-approved transfer using the required character base and matched scene master.
The [crew special-attack catalog](#crew-special-attacks) supplies an additional scene when requested.

## Expression-correct base, then fresh scene

1. Read the character's brief, handoff, approved wardrobe and facial-expression selection. Verify reference hashes
   and inspect the images. Use the current Hardline Anime direction and approved modern ship/city environment.
2. Resolve the existing approved expression on the correct full-body outfit before generating a scene. Reuse that
   state literally, or export its exact approved face/mask/placement recipe onto the original full-body source
   without generative redraw. Verify its approved rendered pixels and unchanged pixels outside the approved face
   region, using that subject's measured placement. Inspect the export. If the approved state is absent, complete
   the character-expression workflow first; do not invent the expression in the splash prompt. Save preparation
   inputs, hashes, approval and verification separately. An export does not create a new wardrobe approval.
3. Inspect that base, then author a complete fresh scene with built-in ImageGen. Required inputs are the subject's
   expression-correct full-body base and the exact approved same-ID scene master, with asset ID and SHA-256 pinned.
   The base controls identity, own proportions, outfit and expression; the master controls pose, camera, crop, layout
   and lighting. An empty environment or equipment reference is optional subordinate support.
4. Apply the complete private same-ID scene recipe, including its fixed pose, camera/crop, object sides and lighting.
   Fit machinery and furniture to natural anatomy. Check human-scaled
   cabin furniture, coherent arms/legs/hands, supported feet/knees, intact pelvis and a plain tail rooted at the rear
   center of the pelvis. Follow the [seated Battle Station recipe](#seated-battle-station) for both hand and boot contacts
   and the tail exit behind the cushion.
5. Save revisions in fresh version folders. A request to re-author means a fresh complete illustration; an earlier
   splash is not a face-edit target. An explicit focused-edit request may use an edit, recorded as such.
6. Preserve every raw PNG at native size, without cropping, resampling or post-processing. Save exact prompts and
   requests, ordered input roles/hashes, output SHA-256 and dimensions. Keep base preparation and scene generation
   in separate records.

## Match the approved pose and setting

Use the exact approved same-ID scene as a required pose/camera/setting reference. The new subject's prepared full-body
base remains primary for identity, own adult proportions, outfit and expression. Empty environments are optional
support for hidden construction details; they cannot rearrange the scene master.

Each S01–S07 has a private recipe specifying camera angle and crop, subject placement/scale, torso and limb pose,
hand/foot support, furniture/equipment geometry, fixed left/right landmarks, viewport contents, lighting and tail route.
Keep each expression tied to its own approved master, including intentional differences among seated variants.
Match the master's aspect ratio; the wide station composition is not forced into the other scenes' 3:2 frame.

Compare each complete candidate beside that master before marking it ready for owner review. Record evidence for
the composition checklist. Wrong camera/crop, mirrored layout, moved bedside furniture, changed support contacts,
wrong viewport contents, flattened night lighting or an incorrect tail route require a fresh revision.
Explicitly inspect signature outfit details, including head accessories, chest emblems and footwear, against the
expression-correct base. Missing outfit details require revision. A correct face and valid PNG hashes do not establish
scene fidelity.

Do this check after each scene. Resolve material drift before expanding the pose to more expressions or characters.
Small subject-specific differences in hair volume, anatomy and wardrobe stay faithful to that subject's approved base.

## Study and approval

Use `characters/<key>/splash-studies/<scene>/vNNN/` within the private Cyberpunk collection. Keep PNGs, exact prompts,
requests, generation records, manifests and review pages together. A selection names every reviewed version and hash.

Present full images and their source records. Record the owner's exact words, date, scope, output hash and size for
each accepted image. Copy only selected native PNGs byte for byte into the private `cyberpunk/splash-art/` collection,
along with exact prompts and resolvable provenance. Preserve prior studies and approvals. Complete-scene approval
does not change a wardrobe master or approve intermediate references independently.

## Short IDs and scene order

Keep technical `id` values and image paths stable. Add per-character `shortId` values such as `S01` for review.
For the crew seven-scene set, assign the initial IDs from the table above. Other owner-requested scene catalogs
have their own character-local IDs and group order. Resolve a master by catalog namespace, semantic scene key,
technical asset ID and image hash; a bare SNN is ambiguous across characters and catalogs.
By default an assigned short ID stays with its scene; new variants
take the next unused ID. Explicit owner-directed renumbering is allowed: save the old/new mapping, date and verdict,
then update the active albums, scene indexes and recipes together. Preserve technical IDs, native files and exact
historical prompts; record authored labels separately so old prompt labels remain resolvable by asset ID/hash.
Use a separate numeric `order` for album position.

For the crew set use `sceneGroup` values `meeting`, `battle-station`, `quarters`, `quarters-kneeling` and `quarters-bed`.
Additional catalogs define their own ordered groups, including `spa-recovery` and `motorcycle`.
Each expression variant retains a distinct `scene` key, so the gallery keeps all variants. The manifest array and
numeric order agree. Short IDs label the local album; publishing and campaign bindings retain existing IDs.

Rebuild the affected approved/splash pages, preserve publication flags, and verify order, exact-image approval,
native bytes and the live local album. Run the private verifier for IDs, groups, hashes and source preservation.
Keep pending scenes outside the approved collection. Explicit album removals preserve historical files and verdicts.

## Additional scene catalogs

The current private workflow README links additional approved scene catalogs, including the ten-scene
Spa Recovery → Quarters → Motorcycle set. These extend the available scenes without renumbering the crew set.
Each includes a visual index, machine-readable catalog, per-scene Markdown/JSON recipes, complete fresh-scene
prompt templates, exact historical provenance, a new-character brief and a composition review template.

Read the entire matched recipe: setting and fixed left/right props, camera/crop and scale, torso/pelvis and limb
pose, support contacts, furniture/equipment geometry and materials, lighting/exposure/palette, outfit/expression
authority, identity substitutions and scene-specific checks. Inspect its pinned native master. Use the subject's
own approved expression-correct full-body outfit as input 1 and that exact scene master as input 2, then generate
a complete fresh scene. Preserve each variant's distinct framing and furnishings.

Historical edit prompts describe how an accepted master was made; they do not replace the current expression-first
method. A descriptive emotion in an older approved scene does not establish a reusable expression-library state.
New sessions must resolve the new subject's own approved expression before authoring. Preserve native PNGs,
original prompts, requests, ordered input hashes and exact approvals. Keep all private scene details and cast
examples under ignored `content/`; this guide contains only the general process.

For the lying-on-back Quarters bed scene, use the owner's current pose refinement: let the thighs angle gently
outward and leave a slightly wider relaxed gap between the thighs and knees than the older image master.
Keep the pelvis and legs naturally supported, the near-vertical overhead camera and tight crop, hands beside
the hips, and lower legs under the foreground duvet. This leg-spacing instruction takes precedence over the
older master's narrower pose. Record it as an explicit override; existing approved master images and original
prompts remain unchanged. A new render still requires its own exact-image approval.

## Crew expression comparison

Author each Tier 1 character's S02 and S08 as one review. Before rendering either scene, compare the prepared
full-body base's face with the approved Determined Pilot or Defiant armor reference at the same pupil
spacing. Record the reference paths, hashes and visual findings. Check the brow and lid tension, mouth curve
and cheek tint. When the expression needs alignment, prepare a versioned face fit using the subject's own
features and outfit, then verify the pixels outside the face mask. Include the base comparison with the rendered
scenes for review.

## Seated Battle Station

Use the private [S02 scene recipe](../content/authoring/character-universes/cyberpunk/splash-workflow-v004/recipes/s02.txt)
with the verified Determined Pilot base first and the pinned seated S02 master second. Match the head-on wide frame,
with ceiling above both ears and deck below the footplates. Seat the pilot against the padded back, with both hands
on the separate side sticks and each boot braced on its own footplate. Mount the shorter center control to the front
crossmember and leave it free.

Route a single natural tail from the rear-center pelvis through the low clearance behind the cushion. The tail
emerges on frame left behind the leg and beside the outboard joystick support. Keep it clear of the upholstery,
pedals, controls and deck. The pilot and chair occlude the root in this view. Check the visible path against the
master before presenting a candidate.

## Lieutenant ship combat

Use the private [Lieutenant Front Seat standard](../content/authoring/character-universes/cyberpunk/enemies/lieutenants/ship-combat-splash-standard-v001/README.md)
for the S05 ship-combat scene. Resolve the lieutenant by `unitId`. Prepare and verify her own approved Determined
expression on her current `combat-station` pilot suit. Give ImageGen that full-body base first and the exact
approved Lieutenant scene master second. Author a complete scene and record the base preparation separately.

Use a centered, wide front view. The lieutenant reclines slightly into the padded high back, grips the two side
joysticks, and braces both boots on separate footplates. The third joystick rises from the center seat crossmember
and stays free. Match the approved bridge layout and lighting. Review the subject's likeness, pilot suit, rank marks,
and supported hand and boot contacts beside the master before requesting exact-image approval.

Save the native PNG, exact prompt and request, and reference hashes in the lieutenant's versioned splash study.
Promote the approved bytes to `cyberpunk/enemies/lieutenants/splash-art/manifest.json` using `role: "lieutenant"`,
the stable scene key `ship-combat-seated-front-reclined`, and character-local S05 after S01–S04. Verify the
Lieutenant's Splash Art tab against the approved hash.

## Lieutenant special attacks

Use the [Lieutenant S06 class standard](../content/authoring/character-universes/cyberpunk/enemies/lieutenants/special-attack-splash-standard-v006/README.md)
for new special-attack art. Each Lieutenant has one character-local S06, selected by her current Ranker class.

1. Find the subject's `unitId` as `identity` in the ranked `elves`, `tieflings`, or `aasimar` entries in
   `cyberpunk/cast/ranker-albums.json`. Match her cast `character.json.id` to that ID. Record the album, class,
   and Ranker revision. For an absent or ambiguous match, reconcile the assignment before choosing a recipe.
2. Select the scene and equipped set below. Use the class-specific master pinned in the S06 catalog.

| Ranker album | Class | Required S06 | Approved sprite set |
| --- | --- | --- | --- |
| `elves` | Tank | Shield Intercept (`special-attack-shield-intercept`) | `shield` · long sword and Tower Shield |
| `tieflings` | Debuffer | Target Suppression (`special-attack-target-suppression`) | `range` · scoped sniper and twin shoulder cannons |
| `aasimar` | Medic | Field Triage (`special-attack-field-triage`) | `medic` · one-handed medic gun and marked backpack |

Prepare her approved Defiant expression on her unhelmeted `full-combat-armor`. Use that prepared base first,
the approved class splash second, and the subject's equipped sprite reference third. Pin the active bundle,
selected set, and reference frames. Match the sprite's gear, mounts and hand contacts. Use her own armor
accent and trim colors for the beam or aura, including its reflections on nearby gear and ground.

Keep the shared basalt overlook, ringed planet and citadel, bridges, and cascades. Use an opaque widescreen
frame and low three-quarter view, with the whole figure visible. Give each class a grounded, right-facing
standing action. Keep both boot contacts, a readable weight shift, and an aligned head, torso, and hips.

- **Tank** · Brace the Tower Shield forward, with the sword held low. Give the shield rim a clearly visible
  character-color aura and keep the face readable. Omit incoming fire.
- **Debuffer** · Use a moderate step, bent lead knee, and braced rear leg. Keep the two-handed rifle aim and
  sightline aligned. One straight laser starts at the muzzle with a character-colored spiral around its core.
  Keep both shoulder cannons idle.
- **Medic** · Step into the aim with the compact one-handed medic gun and the marked backpack visible. Use a
  character-colored recovery field rising from the ground, with sparse medical crosses and a readable face.

Save the native PNG, dimensions, exact prompt and request, preparation records, ordered reference hashes, and
the resolved class and set. Review the stance, equipment, effect origin, and palette beside the class master.
After exact-image approval, register the selected bytes in the Lieutenant splash manifest as S06 in the
`special-attack` group and verify the character's Splash Art tab. Existing approved S06 entries retain their
approved selection until the owner approves a replacement.

## Boss Enemy scenes

Select the requested scene and pose, then resolve the approved outfit, expression and matched master in its private catalog.

| Scene | Outfit and expression | Available poses |
| --- | --- | --- |
| [Ship combat (S11)](#boss-enemy-ship-combat) | Pilot suit, Determined | Approved v006 straight-on front seat |
| [Great blade charge](#boss-enemy-special-attacks) | Unhelmeted full combat armor, Defiant | Approved low-angle two-handed charge |

## Boss Enemy ship combat

Use the [seated ship-combat standard](../content/authoring/character-universes/cyberpunk/enemies/ship-combat-splash-standard-v001/README.md)
when the owner requests a Boss Enemy operating her ship's fire-control station. The scene uses the boss's approved
`combat-station` pilot suit with her own approved Determined expression. Prepare and verify the full-body expression
base first. Supply it as input 1 and the exact approved shot master as input 2 for a fresh, complete ImageGen scene.

Match the v006 master's centered, straight-on wide frame. Show the full head and both footplates with ceiling and
deck clearance. The boss reclines slightly into the padded high back, grips the two side joysticks and braces one
boot on each footplate. The small idle center joystick keeps its round gold cap, narrow shaft and recessed gold collar.
Mount it into the top of the seat's front lip at cushion level, close enough for the cap to overlap the central suit seam
in the head-on view. Keep physical clearance and match the master's stick size, silhouette and projected position.
Preserve the bridge landmarks, suit details and visible mounting of all three controls.

Save both stages under the boss's versioned splash study and promote an exact approved render to the unified Bosses
album with `role: "boss-enemy"`. Resolve the shot by catalog namespace, semantic scene key, asset ID and SHA-256.

## Crew special attacks

Use the private [Laser Rifle Beam standard](../content/authoring/character-universes/cyberpunk/crew-special-attack-standard-v001/README.md)
for the scoped two-handed laser rifle. Resolve the master by catalog namespace, scene key, asset ID and SHA-256.
This scene has its own `special-attack` group after Quarters bed. Assign the next available character-local short ID.

Prepare the subject's own Defiant expression on her approved unhelmeted combat armor and inspect the full-body
result. Pin the equipped sprite frame and any supporting weapon profile. The expression-correct base controls the
character and armor colors. The approved scene master fixes the front-facing, upright step, low camera, alien-planet
landmarks and broad beam composition. The sprite controls the rifle silhouette and grip. Use the subject's armor
colors for the solid rifle housing, panels and trim. Record the beam hue separately. Use an established approved
effect color when available, or pin a signature accent from the subject's approved armor or equipped sprite palette.
Keep the white-hot core and the master's beam geometry. Apply the character hue to the colored sheath, muzzle ring,
streamers and local reflected light. Author the whole scene afresh from a complete prompt.

Check the face above the stock, both hand contacts, both supported boots, one short weight-bearing step, and a
continuous broad beam starting at the visible muzzle. Compare the colored beam edge and nearby reflections with the
pinned character swatch before review. Keep the ear tips, rifle, ringed moon and ringed tower legible.
Use a separate recipe for other weapon families. Record the exact owner verdict before adding any new candidate to
the character's local album.

## Boss Enemy special attacks

Use the [Great blade charge standard](../content/authoring/character-universes/cyberpunk/enemies/special-attack-splash-standard-v002/README.md)
for the held-blade charge. Start with the subject's approved Defiant expression on her unhelmeted full combat armor
as input 1. Use the exact approved charge master as input 2 for the low camera, planted stance, two-handed grip,
alien skyline, ambient lighting and charge shape. Check the weapon against Character Sprite Authoring and use its
authored geometry. A different weapon or action needs its own shot recipe.

Record the subject's blade metal palette and weapon aura hue as separate prompt values. Derive both from her
approved color identity. Use an approved character-specific aura color when available. Otherwise use a signature
accent from her approved armor palette and record the source. The charge master governs the shape, placement,
falloff and intensity of the effect. Apply the subject's aura hue to the inlay emission, edge bloom, tip halo,
wisps, motes and local reflected light on nearby armor.

Frame the uncovered face, entire armor silhouette and full blade. Keep the metal readable through the soft
charge. Compare the aura and its reflections with the subject's pinned palette, and compare the expression, grip,
blade construction and skyline with the appropriate references before recording exact-image approval.

## Character-matched motorcycle paint

For Riding (S09) and City Stop (S10) in the ten-scene catalog, use one livery drawn from the character's approved
biker outfit. Note the main paint, shadow or secondary panel color, and a restrained trim color. Specify the same
palette in both scene prompts. The scene master sets the bike geometry, framing, city and lighting. Keep the
functional lights, windscreen and hardware consistent with that master.

For an approved pair receiving a paint-only revision, pin the two original images by asset ID and hash. Use an
ImageGen paint study per shot, then fit the livery to the original fairings, tank, fender and tail shell using a
scene-specific mask. Preserve the original shading, rider, glass, lamps, hardware and surroundings. Inspect panel
edges, the controls and the boot contacts at native size. Verify zero changed pixels outside the paint mask and
save the native studies, exact prompts and requests, mask, hashes and both finished candidates for review.
Replace each album selection under its existing short ID after the owner approves the exact new image.

## Handoff

Link this guide and the private standard from the character brief/handoff. Record the scene index, exact selected
images, pending revisions and next action. Publishing and campaign integration follow their separate instructions.
