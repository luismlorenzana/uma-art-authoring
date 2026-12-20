# Cyberpunk lieutenant outfit workflow

Start with the private lieutenant `handoff.md`, `README.md`, and
`outfit-standard-v001/standard.json` under
`content/uma-cyberpunk/roster/enemies/lieutenants/`.
The owner-locked standard pins the approved images, their versions, SHA-256 values,
approval evidence, and reusable prompts. Character names, IDs, palettes, references,
exact prompts and verdicts stay in ignored content.

## The selected set

Each lieutenant has one current approved image per look. Her approved pilot suit is
the identity and palette baseline. Add three front-view looks from the locked masters:

| Look key | Construction |
| --- | --- |
| `combat-station` | Existing approved pilot suit, with the original open chest diamond and her accepted elf identity. |
| `full-combat-armor` | Core plate armor with a closed opaque chest diamond, articulated abdomen, shoulder/hip/knee/shin plates, forearm sockets, gloves and armored boots. Keep the face and hair visible. Omit wings, tail, appendage mounts, horns, mantle and weapon. |
| `outdoor-elf-monokini-jacket` | Continuous leaf-cut one-piece, fitted jacket fully open, and high-heel ankle boots. |
| `quarters-front` | Simple soft two-piece quarters outfit, barefoot, following the approved regular quarters cut. |

The outdoor garment has small opaque leaf cups continuing directly into solid,
tapered fabric sections and the compact lower piece. Continuous edge binding and
leaf-vein detailing unify the garment. Keep the central navel opening and open outer
waist. Use direct fabric connections; omit detached cords, doubled connector lines,
outer waist loops, rings and separate bikini-like attachments. Preserve opaque
coverage and the approved cut.

The outdoor jacket has a fitted waist, waist-length hem, slim long sleeves, shaped
lapels, restrained technical seams and small hardware. Keep the front fully open.
The selected boots are fitted above the ankle, with closed almond-point toes, slim
high heels, thin soles and restrained piping, insets and zips. Sandals and earlier
footwear explorations are not the default.

Regular quarters uses an opaque triangle-cup top, ordinary shoulder straps, a small
center join, underbust band and matching simple briefs. Use soft matte fabric and
the subject's palette. Keep the neck, arms, hands, legs and feet free of equipment
bands, jacket, gloves, shoes and stockings. The alternate indoor one-piece remains
an unselected exploration.

## Identity, rank and palette

Resolve the subject by `character.json.id`, matched to `unitId` in the lieutenant
approval manifest. Read her current approved pilot and local references. Her
accepted pilot identity governs face, hair, eye color, small retained accessories,
adult proportions and personal palette. Source references support likeness; they
do not restore removed hats, horns, animal ears or oversized ornaments.

Keep one anatomical elf-ear pair in every adult Lieutenant's look across all Cyberpunk Ranker classes.
Keep an upright head, level eyeline, direct gaze and neutral closed-mouth expression.
Preserve intentional identity features such as an eye hidden by the fringe.

Use her own palette in the shared construction, including garment panels, binding,
hardware and footwear. Do not copy the template subject's colors or identity. Read
cast faction from `character.json`; use the same squad's approved boss for faction
comparison. Preserve Key or Regular rank cues, never Boss cues. Casual quarters
does not acquire combat equipment or extra badges.

## Inputs and sequence

1. For body armor, outdoor and regular quarters, use the subject's own approved
   pilot first, then the matching approved construction master. The pilot controls
   identity, palette, body and frame; the master controls construction only.
2. Use local source art for intake and likeness checks. Add a source image to a
   generation request only with a clear recorded role. Do not import another
   character's head, ornaments, palette or body build from a garment reference.
3. Use built-in ImageGen, one native image per requested asset. Use a fresh version
   for each new image and each revision. A new subject is a fresh render using her
   own identity, not a pasted head on the master.

## Frame and review

Use the shared 1024 × 1536 RGBA8 transparent full-body frame: pupils near y=257,
chin near y=329, soles near y=1486, and generous clear headroom. Keep the subject's
accepted head/body scale. Review sole placement within the recorded 10-pixel
tolerance; record actual bounds rather than moving or scaling the PNG afterward.
Hair and footwear must remain fully inside the frame.

Use Hardline Anime: tapered dark ink, angular cel shadows, controlled signature
colors and restrained highlights. Stand straight on at eye level, shoulders and
pelvis level, arms relaxed slightly clear of the torso, both open hands visible,
feet slightly apart. Omit props, environment, floor shadow, haze, text and guides.

Inspect full-body and equal-scale head views, plus light/dark cutouts. Check
likeness, neutral face and head angle, elf ears, rank, palette, master construction,
anatomy, hands, feet and framing.
Native alpha-1 residue must be reported separately from a strict-zero border;
preserve the original PNG bytes and never silently clean an approved image.

Save the unchanged PNG, exact request and prompt, ordered input paths/roles/hashes,
output SHA-256, dimensions, parent lineage, locked-standard reference, native checks
and visual review in the versioned study. Technical checks do not imply approval.

## Approval and albums

Show the exact candidate selection before promotion. Record the owner's verbatim
verdict, date, precise version/look scope and selected PNG SHA-256. Approval of the
standard authorizes its reuse; each new rendered image still needs its own verdict.

Copy only selected PNGs byte for byte into the lieutenant `approved/` collection.
Match approvals by `unitId` and look. Use a new filename for a replacement, retain
the earlier approved PNG and move its record under `previousAssets`. Keep pilots
and other current looks intact. Never put lieutenant art in the Boss Enemy, Boss
Ally, crew or universe approval directories, or move cast folders by hand.

Keep `cast/album.json` on `approvedOnly: true`, with one current approved PNG per
look. Review pending work in separate study/batch pages. After an authorized album
update, run `pnpm albums uma-cyberpunk`, then `pnpm albums uma-cyberpunk --check`, and verify
the character page selects the approved image. Update the private handoff with the
selected versions, hashes and next task. Publication and publication flags remain
a separate owner-directed operation.

## Splash art

Use the current six-scene catalog in the Lieutenant content README. Resolve the
subject's Ranker class from her `unitId` and follow the [S06 selection table](cyberpunk-character-splash-art.md#lieutenant-special-attacks)
for the required effect, approved class splash, and equipped sprite set. Prepare
the class sprite and approved Defiant armor before authoring S06.

## Facial expressions

Use the private `enemies/lieutenants/expression-standard-v001/standard.json` and
the shared [face-layer workflow](../README.md#cyberpunk-facial-expression-workflow).
Use the current approved look hashes and the same expression set per outfit key.

| Look key | Expression tags |
| --- | --- |
| `combat-station` | `neutral`, `determined`, `angry`, `relieved`, `stern`, `guarded`, `defiant` |
| `full-combat-armor` | `neutral`, `determined`, `angry`, `relieved`, `stern`, `guarded`, `defiant`, `startled`, `distant` |
| `outdoor-elf-monokini-jacket` | `neutral`, `guarded`, `relieved`, `tender`, `determined`, `defiant` |
| `quarters-front` | `neutral`, `relieved`, `guarded`, `tender`, `loving` |

### Intake and calibration

Resolve one commanded squad from the live cast roster. Follow its three unit IDs
in roster order. Record each current approval, approved full-body source ID and
SHA-256, the active portrait library revision and record hashes, and any recent
verdict or promotion receipt. Check the current standard for the requested pairs.
A full squad has 81 outfit states, including 12 neutral crops and 69 edited states.

Resolve the expression reference wearer from the pinned local standard. Compose the
approved neutral and matching expression at their recorded placements. Use the
matching outfit where available. For Outdoor, record the actual reference outfit
per pose. Her biker look supplies Guarded, Relieved, Determined and Defiant, and
her dress and jacket supply Tender in the first squad study. An outfit switch
requires the corresponding reference neutral. Use the assigned Boss's approved
art for squad context when available.

Start with the first Lieutenant's station Defiant, Angry and Relieved. Compare
how the reference brows, lids, gaze, lips and blush move from neutral to each expression.
Calibrate the acting and brow cleanup on the actual assembled portraits before
applying that approach to the rest of the squad. Defiant uses a restrained lip
asymmetry, Angry uses tighter lids and a frown, and Determined uses a steady gaze
and a firm mouth. Station Relieved can part the lips slightly, while armor Relieved
can use a closed smile. Keep Relieved, Tender and Loving distinguishable by lid
tension, attentiveness, lip shape and cheek warmth.

### Face layers and outfit fit

Extract a literal 525 × 700 neutral crop from each approved look. Measure the
224 × 224 face origin per visible outfit. Use built-in ImageGen for one face-only
edit per distinct expression and compatible fit. Submit the Lieutenant's own
native neutral tile first, then the reference neutral and approved expression in that
order. Archive the submitted prompt and request, ordered input hashes, original
output bytes and hash, and retry history. Register generated art against unchanged
landmarks and record any single resample to native size.

Check the eyes, mouth, fringe, scale, head angle and lighting before a layer is
shared. A different eye-to-mouth fit calls for a native layer even if the outfit
uses the same face origin. Verify each wearer’s fit before sharing a layer between station
and armor, and save a separate layer where the fit differs. Reserve `distant` for a scripted
override and bind `loving` where Story supports it.

Measure the exposed original and replacement feature footprints. Replace the
complete displaced brow stroke, including visible ink under translucent fringe,
and feather the mask beyond the stroke. Preserve opaque fringe and covered eyes.
Keep eye color, nose, chin, ears, clips, jewelry, and the approved silhouette.
Center the mouth beneath the original philtrum and preserve its natural lip
thickness and shading. Save the finished straight-alpha face PNG and its exact
alpha-matching mask. The gallery compositor applies the face layer once.

### Review, verification and approval

Review each distinct layer and materially different outfit fit on the normal
composite at dialogue size. Compare the neutral, current approved expression,
candidate, and the pinned neutral-to-expression pair. Inspect high-risk brow, fringe
and mouth joins at 2×. Record findings by character, outfit and expression, fix
visual failures, and inspect the replacement. Check Defiant beside Determined and
Angry, and Relieved beside Tender and Loving.

Run the saved-piece verifier on the exact pieces and standard. Check literal crops,
source hashes, required pairs, dimensions, bounds, placement, alpha parity,
feature guards and exact decoded RGBA hashes. Verify protected nose, chin, opaque
fringe and outside-mask pixels. Keep machine verification and visual findings in
separate records.

Save a private versioned review with an expression sheet per Lieutenant, outfit
fits, source and generation hashes, comparisons and the 2× evidence. Include a
compact face-only page with all three Lieutenants, all 84 states and selectable
close-ups for owner review. Freeze the exact selection before asking for a verdict.
After an explicit complete replacement approval, install the reviewed pieces in
fresh library version paths, archive the superseded active records, and verify
every Facial Expressions tab resolves the new assets and placements. Record the
verbatim verdict, exact selection hash, library revision and album checks in the
promotion receipt and handoff. Start a later squad when the owner authorizes it.
