# Cyberpunk character splash authoring

Use this after the subject's required wardrobe and expressions are approved. Author the scenes requested by the owner.
The private `content/uma-cyberpunk/roster/splash-workflow-v004/README.md` contains the accepted
examples, exact prompts, hashes, scene index, templates and verifier. The Platform character packet links here.

## Scene sequence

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

The core set has seven scenes. Flustered is retired from splash authoring; keep its original files, verdicts and
selection history outside active albums. This retirement does not remove portrait expressions. The current private
standard includes an owner-approved transfer using the required character base and matched scene master.
The [special-attack scenes](#special-attacks) supply an additional scene when requested.

## Outfit and expression references for a fresh scene

1. Read the character's brief, handoff, approved wardrobe and facial-expression selection. Verify reference hashes
   and inspect the images. Use the current Hardline Anime direction and approved modern ship/city environment.
2. Resolve the exact approved full-body outfit and the actor’s active Cyberpunk emote for the expression. Use the
   [face emote workflow](workflows/face-emotes.md) if the actor’s set is pending. Record the emote and outfit hashes in the scene study.
3. Author a complete fresh scene with built-in ImageGen. Use the approved full-body plate for identity, proportions and outfit,
   the emote for the expression, and the exact approved same-ID scene master for pose, camera, crop, layout and lighting.
   Pin each reference by asset ID where available and SHA-256. An empty environment or equipment reference is optional support.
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
approved full-body outfit. Missing outfit details require revision. A correct face and valid PNG hashes do not establish
scene fidelity.

Do this check after each scene. Resolve material drift before expanding the pose to more expressions or characters.
Small subject-specific differences in hair volume, anatomy and wardrobe stay faithful to that subject's approved base.

## Study and approval

Use `actors/<actor-id>/splash-studies/<scene>/vNNN/` within the private Cyberpunk collection. Keep PNGs, exact prompts,
requests, generation records, manifests and review pages together. A selection names every reviewed version and hash.

Present full images and their source records. Record the owner's exact words, date, scope, output hash and size for
each accepted image. Copy only selected native PNGs byte for byte into the private `content/uma-cyberpunk/roster/splash-art/` collection,
along with exact prompts and resolvable provenance. Preserve prior studies and approvals. Complete-scene approval
does not change a wardrobe master or approve intermediate references independently.

## Short IDs and scene order

Keep technical `id` values and image paths stable. Add per-character `shortId` values such as `S01` for review.
For the seven-scene set, assign the initial IDs from the table above. Other owner-requested scene catalogs
have their own character-local IDs and group order. Resolve a master by catalog namespace, semantic scene key,
technical asset ID and image hash; a bare SNN is ambiguous across characters and catalogs.
By default an assigned short ID stays with its scene; new variants
take the next unused ID. Explicit owner-directed renumbering is allowed: save the old/new mapping, date and verdict,
then update the active albums, scene indexes and recipes together. Preserve technical IDs, native files and exact
historical prompts; record authored labels separately so old prompt labels remain resolvable by asset ID/hash.
Use a separate numeric `order` for album position.

For the core set use `sceneGroup` values `meeting`, `battle-station`, `quarters`, `quarters-kneeling` and `quarters-bed`.
Additional catalogs define their own ordered groups, including `spa-recovery` and `motorcycle`.
Each expression variant retains a distinct `scene` key, so the gallery keeps all variants. The manifest array and
numeric order agree. Short IDs label the local album; publishing and campaign bindings retain existing IDs.

Rebuild the affected approved/splash pages, preserve publication flags, and verify order, exact-image approval,
native bytes and the live local album. Run the private verifier for IDs, groups, hashes and source preservation.
Keep pending scenes outside the approved collection. Explicit album removals preserve historical files and verdicts.

## Additional scene catalogs

The current private workflow README links additional approved scene catalogs, including the ten-scene
Spa Recovery → Quarters → Motorcycle set. These extend the available scenes without renumbering the core set.
Each includes a visual index, machine-readable catalog, per-scene Markdown/JSON recipes, complete fresh-scene
prompt templates, exact historical provenance, a new-character brief and a composition review template.

Read the entire matched recipe: setting and fixed left/right props, camera/crop and scale, torso/pelvis and limb
pose, support contacts, furniture/equipment geometry and materials, lighting/exposure/palette, outfit/expression
authority, identity substitutions and scene-specific checks. Inspect its pinned native master. Use the subject's
own approved full-body outfit first, the active Cyberpunk emote second, and that exact scene master third. Generate a complete fresh scene. Preserve each variant's distinct framing and furnishings.

Resolve the new subject’s own approved emote before scene authoring. Preserve native PNGs,
original prompts, requests, ordered input hashes and exact approvals. Keep all private scene details and cast
examples under ignored `content/`; this guide contains only the general process.

For the lying-on-back Quarters bed scene, use the owner's current pose refinement: let the thighs angle gently
outward and leave a slightly wider relaxed gap between the thighs and knees than the older image master.
Keep the pelvis and legs naturally supported, the near-vertical overhead camera and tight crop, hands beside
the hips, and lower legs under the foreground duvet. This leg-spacing instruction takes precedence over the
older master's narrower pose. Record it as an explicit override; existing approved master images and original
prompts remain unchanged. A new render still requires its own exact-image approval.

## Expression comparison

Author each Tier 1 character's S02 and S08 as one review. Use the wearer’s approved Determined emote and direct any Defiant acting from the scene brief in the full render. Compare brow and lid tension, mouth curve, and cheek color against the acting reference at matched face scale. Check likeness against the wearer’s Neutral emote. Record the reference paths, hashes and visual findings with the rendered scenes.

## Seated Battle Station

Use the private [S02 scene recipe](../content/uma-cyberpunk/roster/splash-workflow-v004/recipes/s02.txt)
with the verified Determined Pilot base first and the pinned seated S02 master second. Match the head-on wide frame,
with ceiling above both ears and deck below the footplates. Seat the pilot against the padded back, with both hands
on the separate side sticks and each boot braced on its own footplate. Mount the shorter center control to the front
crossmember and leave it free.

Route a single natural tail from the rear-center pelvis through the low clearance behind the cushion. The tail
emerges on frame left behind the leg and beside the outboard joystick support. Keep it clear of the upholstery,
pedals, controls and deck. The pilot and chair occlude the root in this view. Check the visible path against the
master before presenting a candidate.

## Ship combat

Resolve the character by `unitId`. Prepare and verify their own approved Determined expression on their current pilot
suit (Base Art 03). Give ImageGen that full-body base first and the exact approved scene master second, and author a
fresh, complete scene. Record the base preparation separately.

Use a centered, straight-on wide frame with the full head, both footplates, and ceiling and deck clearance. The pilot
reclines slightly into the padded high back, grips the two side joysticks and braces one boot on each footplate. The
small idle center joystick keeps its round gold cap, narrow shaft and recessed gold collar. Mount it into the top of the
seat's front lip at cushion level, close enough for the cap to overlap the central suit seam in the head-on view. Keep
physical clearance and match the master's stick size, silhouette and projected position. Preserve the bridge landmarks,
suit details and visible mounting of all three controls.

Save the native PNG, exact prompt and request, and reference hashes in the character's versioned splash study. Promote
the approved bytes to `content/uma-cyberpunk/roster/splash-art/manifest.json` with the stable scene key
`ship-combat-seated-front-reclined` and the next character-local short ID. Verify the Splash Art tab against the hash.

## Special attacks

Choose the scene by the weapon in the character's approved equipped sprite set. Each weapon has its own recipe and
approved master. Pin the active bundle, the selected set and the reference frames.

| Equipped sprite set | Scene |
| --- | --- |
| Scoped two-handed laser rifle | [Laser rifle beam](#laser-rifle-beam) |
| Two-handed blade | [Great blade charge](#great-blade-charge) |
| `shield` · long sword and Tower Shield | Shield Intercept (`special-attack-shield-intercept`) |
| `range` · scoped sniper and twin shoulder cannons | Target Suppression (`special-attack-target-suppression`) |
| `medic` · one-handed medic gun and marked backpack | Field Triage (`special-attack-field-triage`) |

### Shield, sniper and medic scenes

Prepare the subject's approved Defiant expression on their unhelmeted Body Armor (Base Art 05). Use that prepared base first,
the approved scene master second, and the subject's equipped sprite reference third. Match the sprite's gear, mounts
and hand contacts. Use their own armor accent and trim colors for the beam or aura, including its reflections on nearby gear and ground.

Keep the shared basalt overlook, ringed planet and citadel, bridges, and cascades. Use an opaque widescreen
frame and low three-quarter view, with the whole figure visible. Give each scene a grounded, right-facing
standing action. Keep both boot contacts, a readable weight shift, and an aligned head, torso, and hips.

- **Shield Intercept** · Brace the Tower Shield forward, with the sword held low. Give the shield rim a clearly visible
  character-color aura and keep the face readable. Omit incoming fire.
- **Target Suppression** · Use a moderate step, bent lead knee, and braced rear leg. Keep the two-handed rifle aim and
  sightline aligned. One straight laser starts at the muzzle with a character-colored spiral around its core.
  Keep both shoulder cannons idle.
- **Field Triage** · Step into the aim with the compact one-handed medic gun and the marked backpack visible. Use a
  character-colored recovery field rising from the ground, with sparse medical crosses and a readable face.

Save the native PNG, dimensions, exact prompt and request, preparation records, ordered reference hashes, and
the selected set. Review the stance, equipment, effect origin, and palette beside the scene master.
After exact-image approval, register the selected bytes in the splash manifest in the
`special-attack` group and verify the character's Splash Art tab. Existing approved entries retain their
approved selection until the owner approves a replacement.

### Laser rifle beam

Resolve the master by catalog namespace, scene key, asset ID and SHA-256.
This scene has its own `special-attack` group after Quarters bed. Assign the next available character-local short ID.

Pin the subject’s approved unhelmeted combat armor and Determined emote. Apply the Defiant acting cue in the full scene. Pin the equipped sprite frame and any supporting weapon profile. The full-body plate controls the character and armor colors. The approved scene master fixes the front-facing, upright step, low camera, alien-planet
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

### Great blade charge

Start with the subject's approved Defiant expression on her unhelmeted full combat armor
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
