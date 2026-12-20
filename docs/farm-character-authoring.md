# Farm character authoring

Open the actor in [Farm Character Art](http://127.0.0.1:4323/character-art/uma-farm). Resolve the existing actor ID
and folder from the installed franchise placement or the applicable role album. Keep art, character records,
prompts, and approvals under ignored `content/`. Roster paths in this guide are relative to `content/uma-farm/roster/`.
Put shared batch plans and reviews under `content/uma-farm/work/`. Follow the repository's owner-private boundary
for every reference and review.
Use [Ranker and the authoring queue](#ranker-and-the-authoring-queue) to confirm a new assignment.

## True Spring base standard

`BASE01` is the approved Spring image for each Farm Uma. Use the same intake and review standard for every
board and source lane. Open [Compact Tier 1 Spring](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-1/spring)
for the current lineup at matching scale. The [locked Tier 1 lineup](../content/uma-farm/work/spring/tier-1-true-base-lineup-2026-12-13.json)
is a pinned comparison set. Use the current Ranker placement for a new assignment and the wearer's album approval for identity continuity.

### Assign each reference one job

| Reference | What it governs |
| --- | --- |
| Original profile and full body in Base Art | The new wearer's face, iris colors, complexion, hair shape and color, markings, and recognizable ornaments. Check hair roots, highlights, ends, and skin against both originals. Apply any recorded owner-approved identity exceptions. |
| Locked Farm eye-and-nose crop | Upper and lower eyelid construction, lash shape, iris exposure, and the soft nose mark for a first Farm render. Take iris color, gaze, and recognizable face cues from the wearer. |
| Same wearer's selected True Spring base, once approved | Their Farm identity, expression, personal proportions, hairstyle, colors, horse ears, tail, and accessory choices on later passes. |
| Exact approved Spring variant for the current board and slot | Garment construction, neckline, sleeve and crop lengths, waist gap, lower garment, hem, hardware, pockets, trim, footwear, and hosiery. Transfer the wearer's palette onto that construction. |
| Shared figure fit and red-jacket Spring standing reference | Natural scale and proportions, straight-on alignment, narrow stance, jacket positioning, and framing. Copy the positioning cues while keeping the wearer's figure and garment identity. |
| Farm studio and finished translation examples | Linework, studio light and background, materials, ear-root ornament scale, and hair-to-tail separation. |

Start with `pnpm farm:spring --intake --actor <actor-id>` for a ranked wearer, or add `--role <uma|human|elf|devil|angel>`
to find an actor in a role album. The intake checks both local originals and the locked Spring references before a
first draft. For an unranked wearer, record the design in the role's brief. For ranked wearers, carry the resolved
board, tier, spot, and Ranker revision into the study. Record each reference's role, path, dimensions, and SHA-256.
Read the original image dimensions in the viewer if the source record omits them. Record any
intentional change to an approved identity color, accessory, expression, or garment detail with its reference and
reason. Show that change beside the previous approved base in the review.

### Check the full plate and the close-up

- **Face and expression.** Use a level, forward-facing head and the calm, closed-mouth Farm base expression.
  Compare relaxed brows and subtly lifted mouth corners with the locked Farm studio plate. Keep the wearer's
  approved iris color, forward gaze, and natural eye opening. Preserve intentional hair coverage around the eyes.
- **Uma features and accessories.** Give a new Uma two naturally rooted horse ears and hair coverage at the sides of
  the head. Omit human earrings and standalone Spring necklaces or chokers, including legacy notes that prescribe
  them. Use only eyewear and small, readable horse-ear or hair ornaments supported by the identity sources or an
  explicit owner decision. Preserve approved garment trim and keep accessory-only edits localized.
- **Figure and tail.** Use the [standard Spring standing pose](farm-spring-authoring.md#standard-standing-pose).
  Check relaxed hands, continuous leg contours, a narrow natural stance, both soles planted at the same level,
  and the required gap between the footwear outlines. Show one tail sweeping visibly to the viewer's right from
  behind the pelvis. Preserve the wearer's tail color, length, and volume, and keep its outline distinct from the
  hairstyle. Use a plain studio ground and full ear-to-sole framing.
- **Outfit.** Compare at matching body scale with the exact assigned variant. Check the neckline and waist gap,
  construction and hem of the skirt, skort, or short fitted shorts, layered fabrics, closures and pocket details,
  exact shoe shape and straps, and approved socks or bare ankles. Inspect the rise, inseams, and hems for open
  seams, exposed skin through the fabric, or an unintended change of garment type.

Review the saved native PNG with a face-and-neck crop, a garment crop, and a full-figure comparison. For a small
correction, use the current approved image and check the surrounding face, color, cut, and pose against it. When
retouches soften the art or alter its proportions, re-render from the pinned identity, design, and fit references.
Save each kept candidate separately and use the [exact-image approval steps](#design-and-review-the-baseline)
before selecting it as the current True Spring base.

### Carry Spring identity across the wardrobe

For an existing outfit, compare its selected album PNG with the same wearer's current approved Spring PNG.
Review the whole lineup at a common figure height, then check flagged details at native size. Check iris color,
complexion, hair color and silhouette, expression, horse ears, head ornaments, and the color, root, and visible
sweep of the tail. Apply the wearer's recorded identity exceptions. Check the outfit against its own approved
design and fit for garment shape, shoes, hosiery, and wardrobe-specific accessories.

Record the Spring, existing outfit, and design PNG hashes for each wearer. Keep approved selections that pass
the comparison. Author only confirmed gaps and show the Spring, current outfit, and proposed revision together
in a focused reviewer. Apply the outfit's own approval workflow to the exact candidate selected by the owner.

## Ranker and the authoring queue

The official Farm roster is **Tier 1–4** across **UMA, GEN, HSR, WUWA, and ZZZ**. Each of the four tiers has ten
spots per board, for 200 official placements. See the [shared Ranker intake](workflows/authoring.md#verify-the-ranker-placement)
for the export and local index fields. Use `cast/ranker-albums.json` → `franchiseBoards` and `franchiseRevision`
for the installed placement. A checklist, folder tier, or earlier review title can describe an older assignment.
Current DLC 1 and DLC 2 use the raw `T5` and `T6` keys. Include DLC only when the requested scope calls for it.

For an official tier batch, pass the board and one of `--tier 1` through `--tier 4` to the relevant queue. Run
the Spring intake from the Art Authoring checkout before drawing. These examples use GEN Tier 4.

```powershell
pnpm farm:spring --queue --board gen --tier 4
pnpm farm:spring --intake --board gen --tier 4 --spot 1
pnpm farm:spring --intake --actor <actor-id> --board gen
```

Match the actor ID, revision, board, tier and spot in the queue, intake and gallery. In Base Art open **Original
references** and read `character.json` and any authoring notes. Use the folder from the index. An actor with no
prior local album starts in `franchise-cast/<identity>/` once the album is installed. If placement, originals,
assigned style or fit cannot be verified, report the missing input before choosing a cut. For setup of the separate
role album sections, `pnpm farm:sections --dry-run` previews changes to versioned metadata.

When an actor moves, use the new within-tier spot for new work and keep existing approved selections and their exact approval records. All four seasonal outfits use the [ten shared VAR assignments](farm-seasonal-authoring.md).

For Garden Party, follow the [approved variant and fit workflow](farm-garden-party-authoring.md). Run
`pnpm farm:garden-party --queue --board <board> --tier <1-4>` for official board-and-slot assignments.

For BASE05 Farm Work, use the [single shared VAR02 design](farm-work-authoring.md). Run
`pnpm farm:work --actor <actor-id>` to find VAR02 for the workwear cut and full-body fit, plus the wearer's approved identity references.

For Combat, author both [magical transformation bases](farm-magical-transformation-authoring.md) for every wearer.
Run `pnpm farm:transformation --actor <actor-id>` to resolve their Spring plate and both locked outfit references.

For swimsuits, use the [shared VAR04 design and fit](farm-swimsuit-authoring.md). Run `pnpm farm:swimsuit --actor <actor-id>`
to verify the wearer’s Spring base and resolve the exact swimsuit and fit references.

For Wedding, use the [five approved ceremony gowns](farm-wedding-authoring.md). Run `pnpm farm:wedding --actor <actor-id>`
to resolve the assigned gown, the wearer’s approved Spring plate, the `UMAVAR01` fit, and the current Wedding look.

For [Spring](farm-spring-authoring.md), [Summer](farm-summer-authoring.md), [Fall](farm-fall-authoring.md), and
[Winter](farm-winter-authoring.md), use the [shared ten-variant workflow](farm-seasonal-authoring.md).
Run the season's `--check` and then resolve the actor or slot. The tools return the shared VAR, its construction
reference and approval status, the wearer's written palette where available, and the fit and season-specific references.
Use the **Four-season lineup** from Farm's Local Art Gallery for reference plates, and the compact season views
for the cast at each tier. Select character album images through the exact-image approval steps below.

## Choose the base workflow

Read the wearer's `character.json` before using an identity reference. Apply its `authoringNotes` together with the
[True Spring base standard](#true-spring-base-standard). Apply the shared Uma anatomy and jewelry rules across all source lanes.

- **Uma** follows the current Farm `README.md`, `handoff.md`, and `approved/style-guide.md` under the Farm universe.
  Use the established identity, horse ears, tail, ornaments, proportions, and approved selections for the direct
  Farm translation. Continue using the regular Uma cast, manifests, and approval records.
- **Human, Elf, Devil, and Angel** use the outside-character intake below when the actor has no approved Farm
  baseline. The lane identifies the source cast. Keep the actor's lane, ID, folder, and rank when designing the
  Farm Uma version. The shared Farm art workflow starts as soon as the exact baseline is approved.

Human, Elf, Devil, and Angel sessions use the same [local review page](#local-review-pages) for Spring translations
and outfit studies.

## Outside-character intake

### Locked Farm Spring references

Read `approved/farm-spring-reference-set.json` under the ignored Farm roster root. Its paths are relative to that
root. Resolve the normal files in place and verify their dimensions and SHA-256 against the set. Record the exact
paths, hashes, and roles in the study. If a reference is unavailable or changes, flag the gap and identify any
substitute in the study before using it. Keep the recorded approved reference stable when an actor's active version
changes. Update the set when the owner selects a new reference.

| Reference role | What to use |
| --- | --- |
| Farm eye construction | Attach the pinned crop for the first full render and use the full eye plate for context. |
| Farm studio and materials | Match soft linework, warm ivory light, and the scale and materials of everyday Farm ornaments. Use the separate red-jacket and shared figure pins for pose and scale. |
| Approved outside-character Spring translation | Compare full-body placement, fringe, ear roots, and accessory fit with a finished translation. |
| Approved Elf Spring translation | Compare the tapered equine ears, botanical or fabric ornament, re-authored eyes, and the separation of long hair from the tail. |

### Design and review the baseline

1. **Identify the source traits.** Read the actor's brief, `character.json`, and `farm-authoring-inputs.json` where
   available. Resolve the original full-body reference and original profile portrait in Base Art. Check the recorded digests. Identify face shape, eyes, hair, colors, silhouette, markings, and
   signature ornaments. Keep the source roles and any missing references explicit in the study record.
2. **Translate the silhouette and design the Spring plate.** Use the actor's own references for identity and the
   locked Farm references for eye construction, anatomy, scale, materials, and finish. Give each input an explicit
   role in the prompt.

   - **Eyes.** Include a literal eye-and-nose crop from the locked Farm eye plate as a separate input to the
     first full render. Use the crop for the upper-lid arch, tapered lashes, rounded lower-lid curve, amount of
     visible iris and single soft nose shadow. Use the identity reference for the actor's iris color, pupil
     placement, gaze and characteristic expression. Save the crop under ignored content and record its
     rectangle, source hash and crop hash. When a source plate has clearly different eyelid construction,
     keep it for comparison and describe its identity cues in the prompt. If a draft still inherits the source
     eyelids, start a fresh full render with the Farm crop. A collar-down crop can carry forward an outfit
     without bringing its earlier eye construction into the generation inputs.
   - **Ears and accessories.** Every Farm character is an Uma. Fit two naturally rooted, tapered horse ears and cover
     the side-ear areas with hair. Omit human earrings even when source art, earlier plates, or older authoring notes
     include them. Carry source colors, placement, or motifs into materials already seen on approved Farm characters.
     A fabric ribbon, flower, or hairpin can express the cue from a mechanical clip or larger headpiece. Fit the
     ornament near the horse-ear root and leave the ear tip and cup readable. Preserve the surrounding face, hair,
     and anatomy during a jewelry-only correction.
   - **Tail.** Root one continuous horsehair tail at the posterior midline of the pelvis. Let the garment cover
     the attachment naturally in a frontal pose. Show the arc on the viewer's right, with its taper readable
     beyond the leg and clear separation from long hair, hands, and footwear.

   | Source lane | Details to translate |
   | --- | --- |
   | Human | Keep the face and hair identity. Carry the characteristic ornament cue into the Farm palette and materials. |
   | Elf | Echo the pointed silhouette in the tapered horse ears and carry over recognizable hair, palette, or botanical details. |
   | Devil | Carry over distinctive horn or tail motifs through hardware, embroidery, or other clothing details within the Farm Uma silhouette. |
   | Angel | Carry over halo, feather, or light motifs through ornament shape, fabrics, or trim within the Farm Uma silhouette. |

   Use the Farm studio standard for the baseline. Draw an adult front-facing figure with level shoulders and
   hips, relaxed visible hands, a warm ivory ground, soft daylight, a faint contact shadow, and full ear-to-sole
   framing. Keep the output at its native portrait dimensions and compare plates at equal figure height. Use the
   approved plates for relative head size, pupil line, accessory clearance, and
   sole line. Adapt the assigned outfit's colors and the wearer's hair, ornaments, and tail within the True Spring
   base standard. Record intentional departures from approved identity or fit for owner review.
3. **Review and pin the exact image.** Compare the full figure with the approved plates at equal figure height.
   Check head size, position of the ears and pupils in the frame, hand placement, tail emergence, and sole line.
   Compare equal-scale eye crops of the source or earlier draft, the proposed plate, and the locked Farm eye
   reference before polishing fine details. Look for a visible change where the source eyes need adaptation,
   then check iris color, pupil alignment and spacing, and expression. Iris height and pupil coordinates can
   make the comparison precise. Use them as observations for that actor and reference, with room for character
   variation.
   Confirm the single soft nose mark, accessory clearance, and readable separation of hair, tail, and hands.

   Use an unused `vNNN/candidate/` for each kept draft. Save the native PNG, exact prompt, ordered reference paths
   and hashes, dimensions, and output SHA-256. Keep raw generation and composition records for a localized
   retouch. Show the draft and reference comparisons on the [local review page](#local-review-pages).
4. **Select BASE01 after owner approval.** Put the exact Spring PNG in the version's `fullBodyAssets` with
   `baseline: true`, its `unitId`, stable asset ID, `outfit: "spring"`, relative image path, dimensions, and SHA-256.
   For a ranked wearer, include `springStyle: { variantId, fitSha256 }`. Record `ownerApproved: true` on the asset
   and bind `approval.status: "approved"`, `approval.by: "owner"`,
   `approval.on`, and `approval.sha256` to the exact owner's verdict. Select the version with `active-study.json`
   and `ownerApproved: true`. Keep intake references and earlier studies on disk for provenance. Base Art displays
   the approved image and a collapsed Original references section. Downstream tabs link to the checksum-verified PNG.

Reopen Base Art and confirm the selected **Spring** outfit serves the approved PNG. For a franchise
album, rerun `pnpm farm:spring --intake --actor <actor-id> --board <board>` and match `references.spring.sha256`
and `approvedSha256` to the owner-approved candidate. For a Human, Elf, Devil or Angel role album, use
`pnpm farm:sections --baseline <human|elf|devil|angel> <actor-id>`. Resolve a pending or invalid approval before
using the plate downstream. Carry the approved baseline entry into later wardrobe manifests with its stable ID
and exact PNG, including when Cyberpunk or Quest references it by the same Ranker identity.

## Shared Farm art after the base

Use the same authoring and exact-image approval workflow as the regular Uma cast. The actor's approved Farm
baseline supplies the face, re-authored eyes, body, ears, tail, ornaments, scale, and Farm palette. Use the exact approved outfit
as the starting image when the expression, scene, or sprite calls for it. Keep each approved downstream asset
in its normal section and separate its verdict from the base approval.

| Pass | Standard workflow |
| --- | --- |
| Outfits | Use the established Farm Spring base and outfit keys. Record the exact identity and garment references. Follow the [Spring](farm-spring-authoring.md), [Summer](farm-summer-authoring.md), [Fall](farm-fall-authoring.md), [Winter](farm-winter-authoring.md), [Farm Work](farm-work-authoring.md), [Garden Party](farm-garden-party-authoring.md), [Swimsuit](farm-swimsuit-authoring.md), [Wedding](farm-wedding-authoring.md), and [Pajamas](farm-life-night-wardrobe.md) workflows. |
| Expressions | Use the [Farm expression workflow](farm-life-expressions.md) and the approved full-body image for the exact outfit. |
| Splash Art | Use the approved outfit and a matching portrait for the scene's expression. Follow the [camera gaze check](#camera-gaze-in-every-splash) before submitting the finished splash. |
| Sprites | Follow the [Farm Character Sprites workflow](farm-character-sprites.md) using the approved Farm design and the requested outfit. |

For Garden Party splash studies, [resolve the wearer's exact registered outfit](farm-garden-party-authoring.md#author-splash-art-from-garden-party)
before choosing the expression and scene references.

For Swimsuit Waterline Recline studies, use the [locked frontal waterline scene](farm-swimsuit-authoring.md#swimsuit-waterline-recline-splash)
with the wearer's exact approved Swimsuit plate and matching Tender portrait. Use the actor and tier lookups in that
workflow for new character batches.

For Wedding studies, use the [locked Cathedral platform scene](farm-wedding-authoring.md#cathedral-wedding-splash).
Approve the wearer's fitted Tearful Joy expression on her selected Wedding base before rendering the splash.

For Farm Work Cooldown studies, use the [locked riverside tree recline](farm-work-authoring.md#farm-work-cooldown-splash).
Fit the splash wardrobe from the wearer's approved BASE05, then prepare Tender from that temporary standing PNG.

For a fresh Farm splash, put the character's approved full-body outfit first, her matching outfit-specific expression
portrait second, and the scene reference third. Use the approved matching portrait when available. Otherwise,
[prepare the expression as a working reference](farm-life-expressions.md#prepare-splash-references) and continue to
the splash. Send the finished splash for owner review. Use the scene reference
for staging, location and light. The original Beach scene uses its locked two-input preparation. For a paired Flustered and
Loving confession, edit the selected Flustered splash in place with the approved Loving portrait and review both together.

Use the translated actor's own folder for Base Art, `dialogue-portraits/`, and `splash-art/`. Solo category
studies use `categories/<category>/characters/<actor-id>/` under the album's existing role root (`enemies/`
for Human, `enemies/lieutenants/` for Elf, Devil, and Angel). Keep source-lane authoring local. Game bindings
and publishing follow their own owner request.

### Camera gaze in every splash

Direct eye contact is the standard for every Farm character splash, including solo, duo, regular outfit-date,
and roster variants. State the gaze in each generation or revision prompt. Use wording such as “She looks directly
into the camera lens. Both eyes focus on the same point at the lens. Keep her scene expression.” Specify the head
orientation separately using the selected composition. For a frontal pose, ask for the whole face square to the lens,
with a level head and centered nose and chin. Apply the same checks to each subject in a group. Record the intended
head orientation and gaze in the versioned study, including the specific target when the scene brief expressly
calls for a different gaze.

Before sending a candidate for review, open the exact saved PNG at normal scene size and inspect each face at
native size or higher. Compare the head angle and visible cheeks with the composition reference, then verify both
irises and pupils meet the stated target together. Check for an unintended head tilt, a sidelong glance, crossed
or divergent pupils, and a change to the intended eyelids or mouth. Correct either mismatch before review. For a
head or gaze revision, show the face at the same scale beside the prior version and link to the full splash.

### Name new outfit art

Farm character albums have ten numbered Base Art slots. The same slot numbers apply to every board and tier.
Base Art displays **Seasonal Outfits**, **Date Outfits**, **Combat**, and **Other Base Art**.
**Date Outfits** displays [Pajamas](farm-life-night-wardrobe.md), Swimsuit, Farm Work, and Garden Party in that order.
The earlier night collections, Kimono, and Night Dress retain their outfit keys and approvals in their
retired studies.

| Album slot | Display name | Outfit key |
| --- | --- | --- |
| `BASE01` | Spring | `spring` |
| `BASE02` | Summer | `summer` |
| `BASE03` | Fall | `fall` |
| `BASE04` | Winter | `winter` |
| `BASE05` | Farm Work | `farm-work` |
| `BASE06` | Garden Party | `garden-party` |
| `BASE07` | Magical Girl (`VAR01`) | `magical-transformation-var01` |
| `BASE08` | Magical Girl Awakened (`VAR02`) | `magical-transformation-var02` |
| `BASE09` | Swimsuit | `swimsuit` |
| `BASE10` | Wedding | `wedding` |

Use the display name in review captions and the outfit key in manifests, image filenames, portrait matching and
splash records. Additional looks follow the numbered slots and retain their existing collection labels.

Use lowercase, hyphen-separated filenames based on the existing outfit keys. Keep the outfit and scene explicit
in the manifest so the gallery and approvals can resolve each file by its established IDs.

| Art | Filename pattern | Example |
| --- | --- | --- |
| Base Art outfit plate | `<outfit-key>.png` | `garden-party.png` |
| Splash Art in that outfit | `<outfit-key>-<scene-key>.png` | `garden-party-flower-bed.png` |

Pajamas use `pajamas.png` in Base Art and `pajamas-bedroom-recline.png` in Splash Art. Both entries use
`outfit: "pajamas"`. The splash records `scene: "pajamas-bedroom-recline"` and the matching standing base ID and SHA-256.

Use a version directory such as `v001/candidate/` for each revision. Keep version numbers and review status in the
directory and study record. Apply the convention to newly authored files and preserve existing filenames, stable IDs,
review links, and approved PNGs.

## Local review pages

Copy the [Farm review-page template](templates/farm-review.html) to the study's `vNNN/candidate/review.html`.
It uses a warm ivory background, lilac captions, a full-figure lineup, and expandable comparisons. Fill in the
actor, pass, version, status, and links. Duplicate the lineup card and comparison section for each reviewed look.
Keep base and outfit pages linked when they belong to the same pass. Use relative links to the approved Spring
PNG, sibling review pages, and `study.json` where available.

For a whole splash set or group, use the [Farm splash review template](templates/farm-splash-review.html).
Save the filled page as `review.html` in the ignored batch folder. Add one section per character and one figure
per selected candidate, in scene order. Use the PNG's native dimensions and a relative path to its versioned file.
The page displays every candidate on open and each image links to its full-size PNG. Keep the exact prompts and
provenance in the scene version folders.

- **Spring translation or focused revision.** Label each source, previous draft, current candidate, and locked
  Farm reference by its role. Show the full figures and the details that answer the review question, such as
  matched eye crops or the fringe, ear roots, and hair-to-tail separation. Open the main comparison by default
  for a single-candidate page. State the visible change and any remaining trade-off.
- **Outfit set.** Put the full set in slot order in the lineup. Put each candidate beside its exact approved
  garment reference in the expanded section, with a matching garment detail below. Flag visible differences in
  cut, materials, layering, or accessories. Link the Standard, Pajama, and Wedding Anniversary study pages when
  they are part of the same wardrobe review.
- **Scale and framing.** Keep the full ear-to-sole plates clickable. The native-scale toggle shows their actual
  pixel widths with horizontal scrolling. Set those widths from the source images when they differ from the Farm
  default. Use the same display scale and crop-window size for a pair of details, and adjust the offsets to align
  the features under review. The template's crop offsets are an example for a full-body outfit plate.
- **Exact-image review.** Show the candidate PNG link, its SHA-256, and the generation prompt. Link the raw
  render when the review PNG has a framing or composition change. Before handoff, open the page locally and
  check the relative links, captions, detail crops, and native-scale view. Keep the page and all filled-in records
  in the actor's ignored study folder. Use only normal references and keep pending candidates off the album.
  Update the page's status when the exact PNG is approved and selected.
