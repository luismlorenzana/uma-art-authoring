# Uma Quest character art authoring

Use [Quest Character Art](http://127.0.0.1:4323/character-art/uma-quest) for the UMA, GEN, HSR, WUWA and ZZZ
franchise boards. The boards show Tier 1–4. Open DLC albums by direct URL when the owner includes them in the
brief. Work by stable Ranker actor ID. Quest is a medieval high-fantasy setting with adult Uma women as the
main cast. Other peoples appear according to the setting and role of the brief.

## Authoring order

1. Verify the assigned Ranker placement, current album, and approved Farm Spring and franchise originals.
2. Establish [Quest Spring](../quest-seasonal-authoring.md) in a fresh actor-local version. Once selected, it is
   the wearer's Quest likeness and palette baseline. Use the shared construction template for each requested season.
3. Register each exact owner-selected outfit in Base Art, then refresh its pins in Expressions, Splash Art and
   Sprites. Each section holds its own versions and approvals.
4. Use the [outfit reference index](#outfit-reference-index) for each requested Date or Combat slot. Follow
   the reference's recorded scope. Use the exact approved outfit required by each downstream asset.

The character record and Base Art reference record pin Farm Spring by actor and SHA-256. Franchise originals
live in the album references folder or the shared Ranker reference library. **Base references** and **Original
references** are available during intake. After approval, use the saved study to reopen the references. The
[working handoff](../../content/uma-quest/work/authoring/README.md) lists the current pilot and the archive.
The [local reference register](../../content/uma-quest/work/authoring/outfit-references.md) links the exact
pilot versions, approval receipts, and review pages for all ten slots.
The [Farm and Cyberpunk workflow comparison](character-art-workflow-comparison.md) explains the design and
production choices carried into Quest.

## 1. Open the character and choose the scope

| Work | Path under ignored `content/uma-quest/` |
| --- | --- |
| Installed board placements and generated queue aid | `roster/cast/ranker-albums.json` and `roster/cast/authoring-checklist.md` |
| Character identity, reference pins and Base Art | `roster/franchise-cast/<actor-id>/` |
| Facial Expressions | `roster/franchise-cast/<actor-id>/dialogue-portraits/` |
| Splash Art | `roster/franchise-cast/<actor-id>/splash-art/` |
| Character Sprites | `roster/franchise-cast/<actor-id>/character-sprites/` |
| Shared fitting masters, lineup reviews, batch briefs and handoffs | `work/` |
| Ranker Enemy Art | `enemies/` |

1. Open the actor from the current franchise board and record the actor ID, board, tier, spot and franchise revision.
   Follow the [shared Ranker intake](authoring.md#verify-the-ranker-placement) to check the board labels and revision.
   Read `character.json` and the album's selected version. For first intake, open **Original references** for
   the source-franchise full-body art and profile. Pin them by file and hash when they establish identity details.
2. Identify the requested wardrobe slot or downstream asset, its current selection and the exact version that
   should supply the starting point. Check review history for an approved construction decision or a pending
   correction before opening a new version.
3. For a new silhouette, establish the cut on the wearer in scope before scaling. For a broad cross-board
   rollout, compare a representative wearer from each included board on the same fit. Use the working brief in
   `work/` to record the representatives, scope, reference choices, review links and unfinished work.
4. Keep actor-specific versions under their actor ID and shared references under `work/`. Save exact prompts,
   references, images and owner verdicts in ignored content. Use invented examples in tracked documentation.
   Handle any owner-private variant through the separate [owner-private workflow](../private-art-variants.md).

For an older installation, `pnpm quest:layout --dry-run` reports pending moves and `pnpm quest:layout --apply`
migrates the roster. Use the canonical folder for new work. Legacy gallery URLs continue through the migration's
alias map. The publisher retains the existing Platform source keys and maps to franchise boards by actor ID.

## 2. Resolve the references

| Reference | Authority | When to use it |
| --- | --- | --- |
| Original franchise full-body and profile for the same wearer | Distinguishing facial features, hair markings, recognizable ornaments and source identity | Intake and to resolve unclear traits |
| Approved Uma Farm Spring for the same wearer | Face, eyes, skin, hair, equine ears and tail, identity ornaments, studio finish and the starting palette | First Quest Spring and later identity checks |
| Approved Farm Garden Party shared fit | Body proportions, torso width, waist level, limbs, stance and figure scale | Every newly authored studio plate and fitting master |
| Approved Uma Cyberpunk Base Art 01 · Spring for the same wearer | Optional fitted-outfit comparison for identity, footwear and silhouette readability | When the brief calls for a comparison |
| Quest shared construction reference for the wardrobe slot | Garment construction, neckline, body-relative seam positions, flare, hem, motif placement and footwear cut | The requested authored slot, within the source's recorded scope |
| The same wearer's approved Quest Spring | Native Quest likeness, approved figure and palette | Summer, Fall, Winter, and later authored Quest wardrobe |
| The same wearer's approved Farm Swimsuit | The exact native PNG and its Farm approval | Verbatim Swimwear import |
| The same wearer's exact approved Quest outfit PNG | Wardrobe, identity and outfit-specific details | Expressions, splash art and sprites for that slot |

Run the Farm resolvers from the Art Authoring checkout. Use the lowercase franchise board key.

```powershell
pnpm farm:spring --actor <actor-id> --board <board>
pnpm farm:garden-party --actor <actor-id> --board <board>
```

Use the Spring resolver's selected `spring` image and the Garden Party resolver's `references.fit`. The latter
comes from the `fitVariantId` in `content/uma-farm/work/garden-party/style-library.json`. The resolver also
reports a wearer-specific Garden Party dress. The shared fit entry is the common anatomy source for Quest.
When a brief calls for an Outdoors comparison, use the [Cyberpunk character album workflow](uma-cyberpunk.md#base-art-identity)
to find the approved numbered Base Art 01 for the same actor. Use Farm Spring for identity and palette and the shared
Farm fit for proportions.

For every input, record its role, actor ID where applicable, asset ID where available, path relative to
`content/`, native dimensions and SHA-256. Verify the selected file against the approval before using it.
Keep the ordered generation inputs in `study.json` and label comparison inputs separately. Store the exact
master as a shared pin in the batch record. When the approved pin changes during a batch, keep the original
record with that attempt and resolve the current pin for the fresh version.

Before rendering, map the Spring or approved Quest colors to garment areas. Describe the dominant cloth, the
secondary cloth, the light facing or lining, the trim and the leather or metal. Record where the signature color
occupies the most area. Optional swatches should identify the source garment, sample window and its lighting.
Check visible color together with swatches, since highlights and wool texture change individual pixel values.

## 3. Establish the Quest wardrobe

### Outfit reference index

Pick the slot in the brief, then open its reference record. For a new wearer, resolve their own identity
and fit inputs using [the reference priorities](#2-resolve-the-references).

| Shared slot | Quest outfit | Outfit key | Construction or import source |
| --- | --- | --- | --- |
| Seasonal 01 | Spring | `spring` | [Locked Spring construction](../../content/uma-quest/work/spring/construction-reference.json) |
| Seasonal 02 | Summer | `summer` | [Locked Summer construction](../../content/uma-quest/work/summer/construction-reference.json) |
| Seasonal 03 | Fall | `fall` | [Locked Fall construction](../../content/uma-quest/work/fall/construction-reference.json) |
| Seasonal 04 | Winter | `winter` | [Locked Winter construction](../../content/uma-quest/work/winter/construction-reference.json) |
| Date 01 | Pajamas | `sleepwear` | [Locked Pajamas construction](../../content/uma-quest/work/sleepwear/construction-reference.json) |
| Date 02 | Swimwear | `swimwear` | [Same wearer's approved Farm Swimsuit](#swimwear-transfer) with the exact PNG and approval |
| Date 03 | Mining Work | `work-outfit` | [Locked Mining Work construction](../../content/uma-quest/work/work-outfit/construction-reference.json) |
| Date 04 | Night Ball | `night-ball` | [Locked Night Ball construction](../../content/uma-quest/work/night-ball/construction-reference.json) |
| Combat 01 | Knight Armor | `knight-armor` | [Locked Combat reference](../../content/uma-quest/work/knight-armor/approved-bases.json), `VAR01` wingless |
| Combat 02 | Knight Awakened | `knight-armor-arcane-wings` | [Locked Combat reference](../../content/uma-quest/work/knight-armor/approved-bases.json), `VAR02` arcane wings |

### Seasonal Outfits

The initial Base Art set uses [shared slots](authoring.md#base-art-outfit-slots) **Seasonal 01–04** for
**Spring, Summer, Fall, and Winter**. Each season has one shared construction
template for every Quest actor. Build each wearer's wardrobe around their approved Spring likeness, palette,
proportions, framing, and studio light. Express the changing climate through linen, wool, leather, closures,
hosiery and shearling. Follow the [seasonal guide](../quest-seasonal-authoring.md) for the templates, color checks,
and exact approval records.

The gallery groups the stable keys `spring`, `summer`, `fall`, and `winter` in calendar order under
**Seasonal Outfits**, regardless of manifest row order.

### Date Outfits and Combat

Base Art shows **Seasonal Outfits**, **Date Outfits**, **Combat**, and **Other Base Art** in that order when
the album contains work for each group. Night Ball appears last in Date Outfits. Add an approved Date or
Combat outfit to the same Base Art inventory as the seasonal outfits, with its own stable outfit key and
exact approval.

| Base Art group | Manifest rule | Brief and review |
| --- | --- | --- |
| Seasonal Outfits | Use the stable season key. | Follow the corresponding locked seasonal cut and the wearer's approved identity and palette. |
| Date Outfits | Set `baseArtGroup: "date"` on the `fullBodyAssets` row. | Use the wearer's Quest Spring likeness and the requested occasion. Review the outfit at the same studio scale and link any separately authored scene through its outfit key. |
| Combat | Set `baseArtGroup: "combat"` on each approved `fullBodyAssets` row. | Use the wearer's Quest Spring likeness and the assigned combat construction. For Crystal Armor, use the exact wingless and arcane-wings references. |

Historical wardrobe studies retain their original records and keys. Selected ungrouped legacy outfits
appear under **Other Base Art**.

Keep new wardrobe batch material in `work/<wardrobe-key>/`. The brief records the wearers, slot, construction
decisions and review status. A shared master record gives the native image path, dimensions, digest, fit pin and
approved version. Put the comparison page alongside the brief and link to the actual actor-local candidates.

### Pajamas and Night Ball construction references

Open the locked construction record for [Pajamas](../../content/uma-quest/work/sleepwear/construction-reference.json)
or [Night Ball](../../content/uma-quest/work/night-ball/construction-reference.json). Verify its native PNG,
version, dimensions, SHA-256 and shared approval receipt. Use the exact master for the outfit cut and details.
Use the wearer's current approved Quest Spring for likeness, complexion, stance and palette, and use the
shared fit to check figure scale and proportions.

- For **Pajamas**, match the embroidered crossover top, waist sash, curved waistband and small hip ties. Check
  complexion against the wearer's Spring in comparable studio lighting.
- For **Night Ball**, match the open long panels, neckline, center band and ornament placement. Match the
  gloves and stockings to each other, and map the colors and accents to the wearer before rendering.

Record the shared construction path, version and digest in each new study and its selected outfit's
provenance. Register the exact owner-selected PNG in **Date Outfits** under `sleepwear` or `night-ball`.
Each wearer selection has its own approval. The
[reference register](../../content/uma-quest/work/authoring/outfit-references.md) links the masters,
their owner receipts, and the source reviews.

### Swimwear transfer

Resolve the requested wearer's approved `swimsuit` selection with
`pnpm farm:swimsuit --actor <actor-id> --board <board>` and confirm it in the Farm album. Verify the exact
PNG, native dimensions, SHA-256 and owner approval. Copy those bytes into the Quest actor's Base Art inventory
with outfit `swimwear` and `baseArtGroup: "date"`. Keep the Farm asset ID, source path, manifest and approval,
native dimensions and digest, and transfer receipt on the Quest selection. Compare the served Quest PNG with
the Farm digest and refresh the downstream inputs. Leave the slot pending when the Farm selection is pending.

The [official import receipt](../../content/uma-quest/work/swimwear/imports/v001/receipt.json) records the
original Tier 1–4 transfer. Use the [Farm swimsuit guide](../farm-swimsuit-authoring.md#resolve-the-inputs)
to resolve the source on later passes.

<a id="mining-workwear-date-outfit"></a>

### Mining Work Date Outfit

**Mining Work** is Quest's workwear counterpart to Farm Work and Cyberpunk Mechanic Work. Register it under
**Date Outfits** with the stable outfit key `work-outfit` and `baseArtGroup: "date"`. The [approved construction
reference](../../content/uma-quest/work/work-outfit/construction-reference.json) pins the master PNG by path,
version, native dimensions, SHA-256 and its shared construction approval.

1. Verify the master and the wearer's approved Quest Spring. Spring supplies the face, hair, complexion,
   equine features, body, pose and palette. The Mining Work master supplies garment construction and
   framing. Use the wearer's own colors for the leather, wool, facing, stitching, brass and boots.
2. Match the sleeveless, fitted, cropped leather vest, deep V, single colored facing and straight short hem.
   Keep the two individually opening buttons and their stitched buttonholes on the short front seam. Match
   the close-fitting short wool breeches, with their separately opening two-button fall-front flap and bound
   cuffs. Finish with the master’s folded-cuff leather work boots and clean, gear-free hip line.
3. Author at the reference's native `1024 × 1536` studio scale. Compare crop height, waist gap, the short hem,
   two distinct opening seams, button placement and footwear at matched scale. Keep the vest and breeches
   fastened in the standing Base Art plate, with the fastenings visible. If repeated edits soften the face,
   grain, buttonholes or seams, redraw from the wearer's Spring with the selected garment as construction.
4. Save the native PNG, ordered reference pins, prompt, study and actor review in the actor's fresh version.
   Keep the paired review under `work/work-outfit/<actor-id>/`. Select the exact wearer PNG independently of
   the master. Record the construction path, version and checksum on the selected row. Verify the **Date
   Outfits** entry against the approval and refresh its downstream input pins.

<a id="crystal-armor-combat-pair"></a>

### Knight Armor Combat pair

The [approved Combat reference record](../../content/uma-quest/work/knight-armor/approved-bases.json) is the
source for both crystal armor construction masters and their side-by-side review. It pins each exact PNG by
path, version, dimensions and SHA-256 and links its approval and study. A standard Knight Armor assignment
covers both forms for the same wearer. Follow the requested form when a brief scopes a single plate.

| Combat variant | Outfit key | Construction |
| --- | --- | --- |
| `VAR01` · Knight Armor | `knight-armor` | The complete fitted crystal set in the standard studio frame, with open space behind the shoulders and arms. |
| `VAR02` · Knight Awakened | `knight-armor-arcane-wings` | The same set with broad, translucent arcane feather wings. Their roots sit behind the pauldrons, and every wing tip stays inside the frame. |

1. Pin the wearer's approved Quest Spring for the face, hair, complexion, equine features, figure and palette.
   Use the shared body fit for alignment and the corresponding Combat master for armor, seams, relative plate
   placement, boot height and wing geometry. Give every input a separate role and verify its exact bytes.
2. Map the wearer's cloth, crystal, trim, gemstones and leather before rendering. Carry a common crystal finish
   through the fitted pauldrons, layered hip plates, bracers, gauntlets and knee-high boots. Hold the fitted
   neckline and waist cut across both forms. For the wings, sample the wearer's crystal faces, bevels and
   overlap shadows directly so the arcane material shares the armor's color family. Keep wing roots visually
   behind the shoulder armor and retain clear separation between solid plate and translucent feathers.
3. Author the pair on the same standing figure at the native `1024 × 1536` studio scale. A focused wing edit
   can derive one form from a clean plate. Check that the shoulders, armor cut, palette, hands, tail and
   boots still match in both. If repeated edits soften likeness, feather edges or armor details, render a new
   plate from the wearer's Spring using the selected Combat form as a construction reference.
4. Save the exact PNGs, ordered input pins, prompts and studies in fresh actor-local versions. Put the paired
   review under `work/knight-armor/<actor-id>/`. Compare the full figure and inspect face and hair, the
   shoulder layers and wing roots, the hip joins and the boot facets at native scale.
5. Bind each owner-selected PNG to its own dated exact-image approval in the active Base Art inventory. Use
   stable per-actor asset IDs, the outfit keys above and `baseArtGroup: "combat"`. In `combatStyle`, record
   `family: "knight-armor"`, `variantId`, `form`, `fitSha256`, `patternSha256` and `referenceRecord`. Use
   `wingless` and `arcane-wings` as the `form` values. The fit hash identifies the wearer's Spring input and
   the pattern hash identifies the locked construction PNG. Each new wearer approval records its own output hash.
6. Keep the prior approved inventory and source records while selecting the new version. Verify each selected
   PNG in **Base Art → Combat**, then refresh the affected Expressions, Splash Art and Sprites input pins.
   Use the exact approved form named for each downstream asset and record its approval separately.

### Make one fitting master

1. Fit the garment to the shared Garden Party body. Use a level, full-front stance, relaxed visible hands,
   planted feet, full ear-to-sole framing, warm ivory studio lighting and clean soft shading. The locked seasonal
   set is `1024 × 1536`. Follow the native framing of the applicable outfit master. Compare at the same
   figure height and record any display crop or registration in the review. Give ears, hair, tail and shoes room.
2. Set construction on that figure. Establish the neckline shape and depth, shoulder width, bodice and
   sleeves, the narrowest point of the torso and waist join, where gores or seams begin, center hem height and
   footwear cuff, sole and toe. Align them relative to the body. Use one full-body image and, when useful,
   a same-scale garment detail or explicit guide positions from the master.
3. Pin the selected master by version, path and SHA-256. Save the reason for choosing it and the checks that
   matter for that slot, such as the exact neckline, waist join, panel shape and boot cut.
4. Start each wearer directly from that master and their own identity reference. Preserve the figure scale,
   stance and garment geometry. Apply the wearer's identity features and fabric palette to the agreed areas.
   Use the same frame and landmarks across the lineup. Generate a fresh plate from the pinned sources if a
   sustained edit chain softens the face, shifts colors or deforms the garment.

### Review a candidate at two scales

| Check | Review at matching lineup scale | Review in the native PNG |
| --- | --- | --- |
| Shared fit | Eye line and shoulder height, waist level, hands, knee height, centered stance and foot placement | Natural shoulders, wrists, fingers, hips, feet and tail root |
| Garment | Same opening, straps or sleeves, bodice length, waist seam, gores, hem and footwear | Seams, closing hardware, edges, stitch quality, folds and material read |
| Likeness | Each wearer reads immediately as the approved Uma identity | Iris shape and color, nasolabial and jaw shapes, hair silhouette and highlights, equine ears, tail and existing adornments |
| Palette | The dominant and secondary areas match the wearer's references under comparable light | Color of facing, seam detail, small trim, metal and leather, and any saturation drift |
| Finish | Full frame, consistent lighting, readable silhouette at thumbnail size | Clean eyes, gradients, linework, PNG dimensions and uninterrupted edges |

Open the reference and candidate side by side. Compare the silhouette at the same scale. Use approved sources
for intentional variations in ear length, hairstyle, tail volume and skin tone. Mark the neckline, waist and hem
guides on the lineup where useful. The guide lines help locate drift and support review of the actual rendered
edges. When the cut changes, correct the master or transfer and compare all affected plates again before approval.

## 4. Save, review and approve Base Art

Use a new actor-local `vNNN` for each material attempt. A version holds its own reviewed art and record.

```text
roster/franchise-cast/<actor-id>/
  character.json
  base-references.json
  active-study.json
  vNNN/
    candidate/
      <wardrobe-key>.png
      prompt.txt
      study.json
      review.html
    manifest.json                 selected Base Art inventory
```

- Preserve the native PNG, exact prompt, intended garment slot, source roles and pins, any crop or registration,
  image dimensions and SHA-256. The study records the actor ID, franchise board, Ranker revision, version, review
  state and selected output. A rerender has a distinct version and output hash.
- Link the candidate, the wearer's identity source, the common body fit, the exact fitting master and any comparison
  from its review. Keep a lineup page under `work/` with links to those actor reviews. Compare in one browser view
  at equal figure scale. Keep earlier accepted attempts and decisions available in their version folders.
- The owner selects a version and exact PNG, with its intended scope. For a batch, enumerate each accepted actor,
  slot, version and digest. Verify the current bytes and dimensions against the reviewed record immediately before
  setting approval. Record the date, scope, verdict and exact digest on the study and selected album row.
- Use a stable per-actor, per-slot asset ID such as `example-actor-spring`. Keep the registered ID on replacements.
  Use the stable wardrobe key and a readable title. Mark the selected seasonal Spring as the Base Art baseline
  for a new seasonal set. When adopting it for an existing album, account for its previous baseline selection.
- Record the wearer and construction pins independently. An actor outfit approval binds that actor, wardrobe
  key, version and PNG. A shared master approval binds the season, variant, master version and PNG. Reuse the
  shared master according to its recorded scope.
- The actor has one active Base Art manifest. When adding another slot or replacing one selection, build the next
  active manifest with the complete approved wardrobe inventory. Carry forward the previously approved slots,
  exact hashes, stable IDs and original provenance. Keep all approved relative image paths resolvable. If bringing
  a prior approved image into the new version, copy its exact bytes and verify the digest. Leave older manifests
  and review URLs available in history.
- Write the verified manifest before switching `active-study.json`. Use `schemaVersion: 1`,
  `activeVersion: "vNNN"` and `ownerApproved: true` for the selected version. Record individual asset approval with
  `ownerApproved: true` and `approval.status`, `approval.by`, `approval.on` and the matching approval hash. The
  version pointer identifies the selected inventory. Each row carries the verdict for its own pixels.
- Reopen the exact character album. Confirm the new slot is **Approved**, open the gallery image,
  and compare its actual PNG digest to the approval. Update the batch brief and lineup to reflect the selected scope.

Base Art displays intake references until the first approved Quest plate is available. After approval, use the
grouped Quest outfits in Base Art and reopen the saved study or reference record for the intake plates.

Example active manifest with an invented actor and illustrative hash. Replace the example values with the current
normal album metadata and the reviewed PNG's digest.

```json
{
  "schemaVersion": 1,
  "actorId": "example-actor",
  "characterNames": { "example-actor": "Example Actor" },
  "fullBodyAssets": [
    {
      "id": "example-actor-spring",
      "characterKey": "example-actor",
      "outfit": "spring",
      "title": "Spring",
      "image": "candidate/spring.png",
      "width": 1024,
      "height": 1536,
      "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "baseline": true,
      "ownerApproved": true,
      "approval": {
        "status": "approved",
        "by": "owner",
        "on": "2026-01-15",
        "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
      }
    }
  ]
}
```

## 5. Prepare downstream albums

```powershell
pnpm quest:albums --dry-run
pnpm quest:albums
pnpm quest:albums --check
```

This command prepares the installed roster's three downstream sections. It verifies selected Base Art against
the actual PNGs, refreshes each section's `inputs.json`, and creates missing version manifests, pointers and
briefs. `--dry-run` previews and `--check` reports outstanding differences. Existing authored manifests and
selections are retained. The input status is `approved-quest-base-ready` when a verified base is available and
`awaiting-approved-quest-base` otherwise. Each base entry gives its asset ID, wardrobe key, hash, dimensions
and path relative to the section folder. Use the outfit required for the downstream asset.

Each section selects its own `vNNN/manifest.json` via a section-local `active-study.json`. The approved outfit is
an input pin, while the output earns its own approval. When an upstream outfit changes, compare its new exact
image to the current neutral, splash or sprite. Record which downstream assets have been checked and which
require a new version. Refresh the section inputs after selecting a new Base Art version.

`quest:albums --dlc-1` scopes preparation to the installed DLC 1 label. The unfiltered dry run covers the
installed franchise and legacy role albums. Use the current board placement and indexed actor folder when
scoping an individual Quest art pass.

### Facial Expressions

Follow the [portrait-first review method](portrait-first-expressions.md) for judging finished pixels. The Quest
manifest and publisher install the outfit-specific result under the actor's `dialogue-portraits/`.

1. Resolve the exact approved Quest outfit and the requested expression keys. Crop Neutral literally from the
   approved outfit at the intended dialogue framing. Record the source PNG hash, crop rectangle, native
   portrait dimensions and Neutral PNG hash. Save the Neutral for each specific outfit.
2. Author acting against that Neutral. Keep head placement, camera, chin line, costume, ear and ornament positions,
   skin values and iris colors stable. Compare the portrait and face detail at equal scale, including brow edges,
   highlights and the transition back to Neutral.
3. Save the exact reviewed finished PNG. When using a fitted face layer, keep integer pixel placement and verify
   its decoded composite against the approved finished PNG. Use the flattened PNG path when the approved result
   needs a whole portrait. Track both PNG byte hashes and decoded RGBA hashes where the manifest calls for them.
   Decoded RGBA hashes are available through the shared portrait delivery check.
4. In the active `manifest.json`, use the actor's `actorId`, the top-level `ownerApproved` and dated `approval`,
   and one `assets` entry per outfit. Use the fields below. In the local viewer, check Neutral and each expression
   at dialogue scale. Confirm the recorded finished pixels are the ones reproduced by the selected output.

| Location | Quest fields |
| --- | --- |
| Outfit set in `assets` | `outfit`, `base`, `baseSha256`, `width`, `height`, `neutralOwnerApproved`, `neutralApproval` and `outputs` |
| Neutral approval | `status`, `by`, `on`, Neutral PNG `sha256` and decoded `rgbaSha256` |
| Finished state in `outputs` | `expression`, `ownerApproved`, dated `approval`, `rgbaSha256`, plus `image` and `imageSha256` for a flattened PNG |
| Fitted state in `outputs` | Same expression, approval and finished RGBA fields, plus `face`, `faceSha256` and integer `position` with `x` and `y`. A set-level `position` can supply the placement. |
| Fitted layer in manifest `faces` | `file`, `sha256`, `expression`, `ownerApproved`, dated `approval` and `outfitScope` for the relevant slot |

Use the requested expression key throughout the study, album and later splash references. Keep outfit-specific
Neutral and acting linked even when a similar face exists for another slot.

### Splash Art

1. Write a brief for the requested scene. Lock the wearer, approved outfit, expression, scene key, moment,
   composition or camera, aspect ratio, gaze, light and major position constraints. For a group scene, resolve
   the exact outfit and expression for every wearer.
2. Supply the approved Quest wardrobe first, the corresponding approved acting reference or expression-correct
   base, and the approved composition reference if the scene has one. The composition guides framing and pose.
   The wearer's own assets guide identity, costume and acting.
3. Preserve Quest garment construction through perspective. Review hands and feet at any support points, tail
   placement, the direction of gaze, readable outfit motifs and the silhouette under scene lighting. Check that
   reflected magic serves the composition and leaves the face and wardrobe legible.
4. Save native images, exact prompts, sources, hashes and decisions in the section version. Register an
   `assets` row with stable `id`, readable `title`, semantic `scene` and outfit key, relative PNG `image`,
   `width`, `height`, `sha256` and dated exact-image `approval`. Use a distinct `scene` key for a variant intended
   to appear separately. Review the full image in the Splash Art tab before selecting it.

### Character Sprites

1. Resolve the approved outfit and the requested sprite job. Record pose, action, facing, canvas, scale,
   transparency, ground line and pivot. For a sheet, capture the number and order of frames, frame dimensions,
   rows and columns, padding and any required naming. Use the target's selected specification.
2. Carry the silhouette, primary color areas, identity details and key equipment into the intended sprite scale.
   Review ear and tail clearance, feet on the ground line, usable negative space, alpha edges and color separation
   on the expected background. Compare frame registration and continuity when the job calls for multiple views.
3. Store the native PNG or sheet, reviewed frame arrangement, source pins, exact inputs and output hash. Register
   `fullBodyAssets` with stable `id`, outfit and pose keys, `title`, relative PNG `image`, dimensions, `sha256`
   and its own dated exact-image `approval`. Select the section version after comparing the intended pose or
   sheet in Character Sprites. Gameplay animation packing uses the target release's separate contract.

## 6. Verify and deliver

| Gate | Confirm before moving on |
| --- | --- |
| Intake | The actor, board, scope and approved input hashes are current, and each reference has a stated role. |
| Candidate | The native image, prompt and reference record exist. The equal-scale lineup and individual comparison open. |
| Approval | Owner selection, date, scope and exact reviewed digest agree with the active inventory. The gallery serves those bytes. |
| Handoff | Each requested downstream asset references the current approved outfit and has its own review record. |
| Delivery | The publication plan has the expected counts, actor IDs, categories and image hashes. Platform readback confirms the approved media and correct franchise board placement. |

Use the local gallery for the approval check. For a local plan, run this from the Art Authoring checkout.

```powershell
node --import tsx --input-type=module -e "import { authoring } from './paths.mjs'; import { planQuestPublication } from './src/quest-publication.ts'; const plan = await planQuestPublication(authoring); plan.assertCurrent(); console.log(plan.counts)"
```

For an owner-authorized Platform delivery, use the publisher below. The dry run reads the signed-in Platform
store to verify the archived baseline and plan the
current payload. Publishing writes hash-named media first, rechecks the selected manifest hashes, updates the
catalogs and refreshes Platform's franchise boards. Verify published media and catalogs, then open the corresponding
Platform actor album and confirm the exact outfit or category appears. Any game integration follows its own release task.

```powershell
pnpm quest:publish --dry-run
pnpm quest:publish
pnpm quest:publish --verify
```

For the next authoring session, leave the selected wardrobe key, version and hash per actor, the exact shared fit
and master pins, the latest lineup, the next requested slot or downstream scope and any open visual issue in the
batch brief. Start a new character art session with the [local opening prompt](../../content/uma-quest/work/handoff/character-authoring-session.txt).
Use the [shared authoring workflow](authoring.md) for cross-universe conventions.
