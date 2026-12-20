# Uma Cyberpunk

Use Tier 1–4 for official franchise authoring. Include a DLC placement when the owner names it in the brief.
Start actor-specific work once the owner assigns the actor or batch and the art category.

## Intake a character

1. Start in the shared Art Authoring checkout. Read `AGENTS.md` and the [shared workflow](authoring.md). Open
   the [local Cyberpunk Character Art gallery](http://127.0.0.1:4323/character-art/uma-cyberpunk).
   Use `content/uma-cyberpunk/work/audits/base-art-final/v001/report.md` for the historical 250-album Base Art
   audit. Check the assigned actor's current album before opening a study.
2. Find the actor in `content/uma-cyberpunk/roster/cast/ranker-albums.json` by stable Ranker ID. Use
   `franchiseBoards[].members[]` to resolve `identity`, `key`, `folder`, `album`, `tier`, and `spot` for UMA, GEN,
   HSR, WUWA, or ZZZ. Check the [franchise revision](authoring.md#verify-the-ranker-placement). The `folder` is
   relative to `content/uma-cyberpunk/roster`. Open
   `/character-art/uma-cyberpunk/<board>/<identity>` and check which numbered looks are already approved.
   For a newly placed Ranker identity without a local album, preview the Cyberpunk roster setup with
   `pnpm ranker:albums --universe uma-cyberpunk --boards-only --dry-run`. After verifying the placement,
   confirm that the preview succeeds before applying a roster refresh. If the importer rejects the current
   Ranker export, preserve the installed roster. Use the verified installed albums and report any missing
   placement or album. Use the installed role and key for each approval below.
3. For a fresh 01, read the actor's `character.json` and verify the Farm Spring PNG against
   `farmSpringReference.sha256`. Resolve `farmSpringReference.file` under `content/uma-farm/roster` when
   `storage` is `farm-roster` and under
   `content/reference-cache/farm-spring` when it is `shared-cache`. In the album, expand **Original references**
   for the source-franchise full-body image and profile portrait. Record the exact paths and SHA-256 of both.
   If the actor uses shared Ranker originals, verify the paths and hashes in `rankerReference`. The gallery can resolve the
   wearer’s approved Farm Spring from the Farm album. If the reference is pending, start with Farm Spring authoring.
4. Resolve the fit source in `content/uma-farm/work/garden-party/style-library.json`. Look up the `styles` entry
   named by `fitVariantId` (`UMAVAR02`) and verify `image.path` against `image.sha256`. If the wearer has an
   approved Farm Garden Party plate, use it for their pose and fit and record its exact pin as well. The
   [Garden Party guide](../farm-garden-party-authoring.md) explains how to resolve a wearer's approved look.
5. Check the shared construction pin for the next outfit in slots 01–05, 07–09, and 11–12. Resolve its `selected.image`,
   `selected.sha256`, and `approvalRecord` under `content/`. Verify that the PNG and owner approval carry the
   selected SHA-256. Keep shared references at their recorded paths. Resolve any missing pin, pending approval,
   or hash discrepancy before using that input.

## Character authoring sequence

Start with Spring for each character. Shared plates define the cut. The wearer's own references define
who wears it. Plan briefs and reviews in [shared slot order](authoring.md#base-art-outfit-slots). Use the local
Base Art numbers and outfit keys in album records and downstream recipes.

| Shared slot | Local Base Art | Look | Shared cut under `content/uma-cyberpunk/work/` |
| --- | --- | --- | --- |
| Seasonal 01 | 01 | [Spring](#base-art-identity) | `outdoors/construction-reference.json` |
| Seasonal 02 | 07 | [Summer](#seasonal-outfits) | `summer-outdoors/construction-reference.json` |
| Seasonal 03 | 08 | [Fall](#seasonal-outfits) | `fall-outdoors/construction-reference.json` |
| Seasonal 04 | 09 | [Winter](#seasonal-outfits) | `winter-outdoors/construction-reference.json` |
| Date 01 | 04 | [Pajamas](#pajamas) | `pajama/construction-reference.json` |
| Date 02 | 10 | [Swimsuit](#date-outfits) | Wearer's exact approved Farm Swimsuit |
| Date 03 | 11 | [Mechanic Work](#mechanic-work) | `mechanic-work/construction-reference.json` |
| Date 04 | 02 | [Biker](#biker-outfit) | `biker/construction-reference.json` |
| Combat 01 | 05 | [Body Armor](#body-armor) | `armor/construction-reference.json` |
| Combat 02 | 12 | [Armored Awakened](#armored-awakened) | `armored-awakened/construction-reference.json` |
| Other 02 | 03 | [Pilot Suit](#evangelion-inspired-pilot-suit) | `pilot-suit/construction-reference.json` |

Keep the existing Base Art numbers. Slot 06 is retired.

### Create the first complete Base Art set

1. Start a fresh set at 01. For an existing album, verify the active version and owner receipt for the requested
   slots and resume at the first incomplete requested slot. For a revision, start from the exact active approved
   outfit and limit changes to the assigned correction. Use the recorded original full-body and profile references,
   approved Farm Spring, and Garden Party fit for the first Outdoors plate.
2. Show the exact 01 candidate. Once the owner approves it, register it in the role's album and pin the
   approved PNG. For a full new set, author 02–05, 07–09, and 11 from that exact 01 for likeness and palette.
   Use each outfit's own construction pin for the cut. Review 07–09 beside the approved Spring.
3. After slot 05 is approved and registered, author 12 from that wearer's exact approved Body Armor. Use the
   Armored Awakened pin for the wing construction. Review the candidate beside the wearer's Body Armor.
4. Register each approved version. Check the album has one active owner-approved PNG in each requested slot.
   A full new set covers 01–05, 07–09, and 11–12, with 10 added from Farm where the wearer has an approved Swimsuit.
   Open each selected image and check its version and hash against the approval receipt. Slots 01–05 control when
   the album hides the Farm Spring section.

Create one approval-ready studio plate for each look. Match the Farm rendering in the fit and identity references,
including soft shading, clean linework, and simple studio lighting. Use a forward-facing relaxed stance with
clear hands, visible shoes or feet, and enough clearance for ears and tail. Use a consistent **1086 × 1448**
canvas and figure scale across the set. Preserve the wearer's face, expression, hair, eyes, skin tone, body
proportions, and established ears, tail, and ornaments wherever the garment allows them to show. Keep the
wearer's palette recognizable through the main fabric, secondary panels, trim, and hardware.

## Base Art identity

**Spring** (local Base Art 01) establishes the Cyberpunk identity. Use the wearer's approved Farm Spring plate for
Farm rendering, likeness, head angle, facial alignment, expression, hairstyle, headwear, and the clothing palette.
Use their original full-body image and profile to confirm identity details. Follow Farm Spring for colors and
personal accessories. Carry over franchise outfit accessories only when the owner requests them. Use the Garden
Party fit pin for proportions and stance. Transfer the shared Outdoors plate's cropped open jacket, fitted crossover
top, short skirt with two contrast pleats, and closed-toe walking boots with low platform soles. Match the jacket's
short oversleeves and the fitted inner sleeves that extend to both wrists, with the hands visible beyond the cuffs.
Give the construction a casual city-walking finish in the wearer's own palette. Keep the neck free of chokers,
including fabric bands, ribbons, collar straps, and fitted choker jewelry. This applies to new plates and
refreshes even when a reference shows a choker. Preserve the wrap, jacket lapels, and their seam geometry.

Match the V opening from the inner jacket lapels to the point where the wrap seams meet. Preserve the reference
width, depth, and diagonal seam direction while fitting the top to the wearer's proportions. Keep the opening
clear of added underlayers, inserts, or chest accessories. If the owner specifies a separate neckline reference,
record its role, path, and SHA-256, and use the shared construction plate for the rest of the outfit.

Before showing the full-body candidate, compare its face with the approved Farm Spring at the same scale. Check
that the head angle, facial centerline, and gaze match. Compare same-scale torso crops of the candidate and neckline
reference to check the opening, wrap seam junction, and surrounding lapels. Correct any drift and recheck the whole plate.

Approve 01 before using it on 02–05, 07–09, or 11. Resolve the exact approved 01 PNG from the actor's role manifest.
Pin its asset ID, path, and SHA-256 as the source of their Cyberpunk likeness and colors. Use the wearer's approved
outfit itself for outfit-specific expressions and splash preparation.

<a id="seasonal-outdoors"></a>

## Seasonal Outfits

Spring is the general-purpose outfit for temperate settlements, station concourses, and climate-controlled
districts. The other three looks adapt the same wardrobe to planetary climates. The season names label the
wardrobe in the album.

| Look | Construction checks |
| --- | --- |
| 07 Summer | Preserve the deeper sleeveless crossover and the assigned lower garment. Match the cooling mesh, climate clasp, lightweight closed-toe boots, and ash-seal cuffs for hot volcanic settlements. |
| 08 Fall | Match the open mid-thigh weather coat, sealed seams, fitted cuffs, opaque stockings, and wet-grip soles. Show the open front and the wearer's crossover top as in the pin. |
| 09 Winter | Match the long insulated coat, open collar and deep crossover V, heated side panels, thermal tights, and ice-grip boot hardware for tundra settlements. |

Verify the exact construction PNG and owner receipt in each season's `construction-reference.json`. Use the
wearer's approved Cyberpunk Spring for face, proportions, stance, and palette. Transfer the seasonal
pin's garment construction, including deliberate panel and hardware details, to that wearer. Keep the wrap
seam and lower-garment construction readable. Check color continuity against the wearer's Spring in the same
lighting. Keep the neck free of standalone chokers and leave the wearer's ears, hair, and tail readable.
Compare same-scale neckline crops for the shoulder edges, width of the V, and point where the crossover meets.
Use the season's approved crop to correct an opening that closes higher or narrows on transfer. For Fall and
Winter, compare the two front panels at the same heights near the hem. The panels should hang at matching lengths
and expose comparable widths of each stocking in the neutral studio pose. For Winter, compare the visible insulated
cuffs, shaft height, diagonal straps, deep lug soles, and heel ice-grip hardware at the same scale in the wearer's
approved colors.

Use `detailReferences` from the current construction pin when available. Derive any new construction crop from the
current selected PNG and record its source path, SHA-256, and crop bounds. When the owner selects a replacement
shared construction plate, register the exact PNG in the album, then update the construction pin and its detail
references to that approved version.

Show all three exact candidates beside Spring at 1086 × 1448 and obtain owner approval for each selected PNG.
If Spring itself needs a cut correction, present that revision against the active Spring plate and keep using the
active approval as the likeness and palette source until the owner selects the replacement.

## Biker outfit

Use `content/uma-cyberpunk/work/biker/construction-reference.json` to resolve the owner-approved full-body
Biker plate. Verify its SHA-256 against the PNG and the linked approval record. Use that exact plate for the
cut of every Biker outfit. Match the jacket silhouette, collar, sleeve and cuff construction, racing panel
shapes, suit opening, zipper path and stop, knee reinforcements, gloves, and boots. Fit that construction
to the established Uma Farm proportions and the wearer's identity.
Inspect the opening and the zipper stop at full size. Keep the lower closure and its surrounding panels
continuous so the zipper sits in the garment cleanly.

Keep the exposed neck free of chokers in every Biker plate, even when a shared or identity reference shows
one. Preserve the jacket's integrated collar, lapels, opening, and zipper. When refreshing an existing approved
Biker plate, remove only the standalone choker and restore natural skin shading where it sat.

Use the wearer's own approved **Base Art 01** as the sole source for their color identity. Apply those colors
to the shared suit's leather panels, stripes, trim, and hardware. Use the shared Biker plate only for garment
construction. Limit Cyberpunk image inputs to those two plates and use the approved Farm fit plate for body
proportions when needed. Record the exact reference roles, paths, and SHA-256 values with each new study.

<a id="date-outfit"></a>

## Date Outfits

The album lists Pajamas (04), Swimsuit (10), Mechanic Work (11), and Biker (02) in **Date Outfits**.
For a Swimsuit import,
match the Farm and Cyberpunk albums by stable Ranker identity. Resolve the wearer's active, owner-approved [Farm Swimsuit](../farm-swimsuit-authoring.md)
and verify the PNG against its approved manifest. Copy the exact PNG to the Cyberpunk role's approval collection
and register it as `swimsuit` with its original dimensions and SHA-256. Leave the slot open when the wearer has
no approved Farm Swimsuit.

In the actor's `date-outfit-imports/vNNN/swimsuit/` folder, record the Farm asset ID, image and manifest paths,
original owner approval, source version, and selected hash. Record the owner's import direction with the Cyberpunk
approval. Verify that Date Outfits serves the exact selected PNG. Open installed DLC albums by their direct album
URL when their band is outside the board listing.

### Mechanic Work

Resolve the approved studio plate through `content/uma-cyberpunk/work/mechanic-work/construction-reference.json`.
Verify `selected.image` against `selected.sha256` and the linked owner approval. Use the pinned plate for the
garment and hardware construction. Use the same wearer's own approved Cyberpunk Spring (01) for
likeness, figure scale, pose, and palette. Start a fresh rendition from those two plates.

Match the fitted cropped vest, standing collar, deep V, short front closure, and flat sleeveless shoulder
panels with narrow bound armholes. Keep the shoulder line free of tabs or pads. Match the short, fitted
bottoms, broad hip panels, and the front zipper that runs through the two waistband ends into the closed
fly. Keep the waistband clear of crossing belts and the hips clear of tool pouches. Carry over the compact
diagnostic wrist cuff and steel-toed deck boots. Use the wearer's palette for fabric, panels, trim, and hardware.

Save the full-body 1086 × 1448 study in `mechanic-work-studies/vNNN/` under the actor's indexed album. Compare
it beside the approved Spring and construction plate. Register the exact owner-approved version as Base Art
11 with outfit key `mechanic-work` using the role's approval collection.

## Evangelion-inspired pilot suit

Use `content/uma-cyberpunk/work/pilot-suit/construction-reference.json` for the owner-approved full-body
pilot suit. Verify the PNG against the SHA-256 in the reference and approval records. Match its one-piece cut,
high collar and clasp, diamond opening, shoulder fittings, round sensor, angular panel seams, gloves, and boots.
Fit that pattern to the wearer's identity using the approved Uma Farm body proportions, relaxed stance, and
full-body studio framing.

Use the wearer's own approved **Base Art 01** for likeness and as the sole source of colors for the shell,
panels, trim, hardware, and sensor. Use the locked pilot-suit plate for construction only. Limit Cyberpunk image
inputs to those two plates. Use the approved Farm fit plate for proportions and pose, and record each input's
role, path, and SHA-256 in the studies kept in the actor's album folder.

## Pajamas

Use `content/uma-cyberpunk/work/pajama/construction-reference.json` to resolve the approved full-body
pajama plate. Verify the exact PNG against the reference and approval hashes. Match the short fitted cotton
tee, cap sleeves, deep scoop neckline and narrow binding, and the low-rise cotton briefs with contrast trim.
Keep the bare neck and matte fabric finish of the approved garment. Use the approved Farm fit plate for
proportions, barefoot stance, and full-body framing.

Use the wearer's own approved **Base Art 01** for likeness and the pajama colors. Use the locked pajama
plate only for the garment construction and fit. Record the reference roles, exact paths, and SHA-256 values
with each versioned study in the actor's album folder.

## Body Armor

Resolve the approved full-body plate through `content/uma-cyberpunk/work/armor/construction-reference.json`.
Verify the exact PNG against its approval hash. Use it for the plate layout, including the closed
chest diamond and centered sensor, shoulder shells, articulated abdomen, forearm and hip guards, knee and
shin plates, gloves, and boots. Use the wearer's own **Base Art 01** for likeness and palette, and the approved
Farm fit plate for proportions and relaxed full-body stance. Keep the wearer's natural ears, hair, head
ornaments, and tail visible.

## Armored Awakened

Use the wearer's exact approved **Body Armor** (05) as the edit target. Preserve their likeness, proportions,
forward-facing stance, armor plate layout and palette, visible face and ears, head accessories, and natural tail.
Resolve the owner-approved `selected.image` from
`content/uma-cyberpunk/work/armored-awakened/construction-reference.json` and verify its PNG SHA-256 and owner
receipt. Use the pinned plate for the wings' construction and silhouette. Derive the material colors from the
wearer's approved Body Armor.

Lock the two wing roots close behind the shoulder blades with short recessed hinges. Match the swept dragon
silhouette, low hooked crests, fanned ribs and stepped, pointed trailing edge. Use overlapping mechanical plates
with inset color panels and compact fittings. Keep the full figure and both wings in a **1086 × 1448** studio plate
at the wearer's Body Armor scale. Check that the back mounts sit close, the wings read as a matched pair, and the
face, hands, natural tail, and boots remain visible. Check both wing tips for side clearance.

Save the study in `armored-awakened-studies/vNNN/`. Compare the exact candidate with the wearer's approved Body
Armor and check wing construction against the pin. Register the approved candidate as Base Art 12 in **Combat**.

## Number and approve a local look

1. Under the resolved actor folder, use `outdoor-studies`, `biker-studies`, `pilot-suit-studies`, `pajama-studies`,
   `armor-studies`, `armored-awakened-studies`, or `mechanic-work-studies`. For 07–09, use `seasonal-outdoors-studies/vNNN/<season>/` and
   keep combined comparisons in that version. Pick the next unused `vNNN`. Keep the exact
   prompt, native render, and `candidate/candidate.png` with `candidate/study.json`. Record the stable actor ID,
   board, tier, spot, Ranker revision, Base Art number, look, version, candidate dimensions and SHA-256, and each
   reference's role, exact path, dimensions, SHA-256, and asset ID when available. Record any normalization.
   Save shared reviews and handoffs under `content/uma-cyberpunk/work`.
2. Check the candidate beside the cut source and the wearer's identity and fit sources. Check the silhouette,
   garment details, palette, anatomy, stance, framing, footwear, and ear, hair, and tail continuity. Check the
   neck at full size for standalone chokers on 01, 02, and 07–09. Show the exact proposed version for review.
   Wait for the owner's explicit selection of that version before promoting it. Revisions get a new `vNNN`.
3. Copy the selected PNG into the role's approval collection as `<actor-key>/base-art-<NN>-<study-version>.png`,
   for example `example-actor/base-art-01-v003.png`. Check the source and copy SHA-256. Use the existing
   collection `manifest.json` and the role keys below. Register the stable per-look asset ID, actor, display
   title, look key, dimensions, image SHA-256, source study, and integer `baseArtNumber` from the sequence table.
   Keep the owner's exact verdict, date, scope, and selected hash in a study approval record, and include
   `approval.status: approved`, `approval.by: owner`, and the matching `approval.sha256` on the album row.
4. Replacements keep the stable asset ID, look key, and assigned number. Use a fresh versioned filename and
   keep the preceding selection and approval in `previousAssets`. Check the local album displays seasonal slots
   in Spring–Winter order and the remaining looks in ascending order within their sections. Reopen each
   selection and verify its SHA-256. Publishing and game changes
   require separate owner direction.

| Roster role | Approval collection under `content/uma-cyberpunk/` | Manifest identity and outfit fields |
| --- | --- | --- |
| Crew (`characters`, `franchise`) | `roster/approved` | `characterKey`, `unitId`, and `outfit` |
| Boss (`bosses`) | `roster/enemies/approved` | `unitId`, `look`, and `kind` (`casual`, `base`, or `combat`) |
| Lieutenant (`lieutenants`, `aasimar`, `elves`, `tieflings`) | `roster/enemies/lieutenants/approved` | `unitId`, `look`, `kind: lieutenant`, and the existing `faction` |

| Base Art | Crew `outfit` | Boss `look` and `kind` | Lieutenant `look` |
| --- | --- | --- | --- |
| 01 | `outdoors` | `outdoors` · `casual` | `outdoors` |
| 02 | `biker` | `biker` · `casual` | `biker` |
| 03 | `pilot` | `combat-station` · `base` | `combat-station` |
| 04 | `pajama` | `pajama` · `casual` | `pajama` |
| 05 | `armor` | `space-body-armor` · `combat` | `full-combat-armor` |
| 07 | `summer-outdoors` | `summer-outdoors` · `casual` | `summer-outdoors` |
| 08 | `fall-outdoors` | `fall-outdoors` · `casual` | `fall-outdoors` |
| 09 | `winter-outdoors` | `winter-outdoors` · `casual` | `winter-outdoors` |
| 10 | `swimsuit` | `swimsuit` · `casual` | `swimsuit` |
| 11 | `mechanic-work` | `mechanic-work` · `casual` | `mechanic-work` |
| 12 | `armored-awakened` | `armored-awakened` · `combat` | `armored-awakened` |

### Audit approved Outdoors and Biker plates

Work through the current Ranker tiers in order. Inspect the exact active approved 01 and 02 PNGs and identify
standalone chokers at neck scale. For each affected plate, use the current approved outfit as the edit target.
Restore the skin and its shading in the covered area and preserve the wearer's likeness, pose, palette, collar
and outfit construction. Pin the currently approved Outdoors PNG for Biker likeness and colors. Use it as a
generation input when needed for the localized edit.

Keep already bare-neck plates and garment-integral collars in the existing selections. Save each correction in
its own versioned study. Show the old plate beside the exact proposed candidate and use the normal image-level
approval steps to register a replacement.

## Reference visibility and archive

Base Art displays **Seasonal Outfits**, **Date Outfits**, **Combat**, and **Other Base Art** in that order.
Spring (01) and the three biome looks (07–09) belong to Seasonal Outfits.
Combat displays Body Armor (05) followed by Armored Awakened (12).
The Farm Spring **Base reference** section is available until the owner has approved all slots 01–05.
The source file and the actor's `farmSpringReference`
pin retain the first-pass lineage. **Original references** stays available in the album.

Restored legacy Cyberpunk reference plates are archived in their approval manifests' `previousAssets` with
`albumRemoval.status: removed-from-album`. This removes them from active Base Art and preserves the original
file paths and checksums for historical studies. Start new outfits with the construction pins above. A
fresh session can use `content/uma-cyberpunk/work/handoff/character-authoring-session.txt` as its opening prompt.

## Other Cyberpunk workflows

Start extra character art from the exact approved Cyberpunk outfit in scope. For Expressions, follow the
[portrait-first method](portrait-first-expressions.md) and the [Cyberpunk expression workflow](../cyberpunk-expressions.md).
Use the same approved portrait PNG for face zoom, delivery parity and later splash references. Follow the
[Splash Art](../cyberpunk-character-splash-art.md), [Sprites](../cyberpunk-combat-sprites.md), or
[Duos](../duo-splash-authoring.md) guide for the category's references, review, and registration. The
[boss](../cyberpunk-bosses.md) and [lieutenant](../cyberpunk-lieutenant-outfits.md) guides cover role-specific delivery.
Use `content/uma-cyberpunk/enemies` for the separate Cyberpunk `enemyRanks` board. Group a newly authored enemy
by its stable unit ID, then by Base Art, Expressions, Splash Art, or Sprites. Preserve the board's faction and slot
metadata with its manifest. The legacy `publish --enemies` command processes the Human and lieutenant roster; their
published media belongs in Character Art. Keep campaign source manifests, sprite bundles,
and game release bindings with their owning workflow. Use `content/uma-cyberpunk/work/splash-art` for external splash
studies and `content/uma-cyberpunk/work/handoff` for the shared game publishing handoff.
