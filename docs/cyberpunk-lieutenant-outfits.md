# Cyberpunk lieutenant outfit workflow

Start with the private lieutenant `handoff.md`, `README.md`, and
`outfit-standard-v001/standard.json` under
`content/uma-cyberpunk/roster/actors/<actor-id>/` for studies. Shared approvals live in `roster/guest-cast/lieutenants/approved/`.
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

Resolve the lieutenant’s approved Cyberpunk identity baseline by unit ID. Use [Face-relative Balanced](workflows/face-emotes.md) to render and approve one set across the wardrobe. Keep the exact source pins in the emote study and verify the active set in the local album. Use the selected outfit and the requested emote for scene references.
