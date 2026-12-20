# Farm Work authoring

**VAR02 is the shared BASE05 Farm Work design.** Use the same tied check shirt, cuffed denim shorts and work
boots across UMA, GEN, HSR, WUWA and ZZZ in the four official tiers. The wardrobe key is
`farm-work`. The [Farm Work reviewer](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/farm-work)
shows the official plate on each board tab. The ignored register `content/uma-farm/work/farm-work/style-reference.json`
pins the approved VAR02 plate and the comparison used in its original approval by exact path, dimensions and SHA-256.
Use the approved VAR02 plate as the garment and full-body fit reference for new Farm Work art.

## Resolve the references

```powershell
pnpm farm:work --check
pnpm farm:work --queue --board uma --tier 1
pnpm farm:work --actor <actor-id> --board <board>
```

`--check` verifies the exact VAR02 approval and its pinned PNGs, and reports the installed roster count. Use
`--queue` with `--tier 1` through `--tier 4` for an official batch. Actor lookup returns the wearer's approved Spring and Garden Party plates
when available, the exact VAR02 garment and full-body fit, and the current BASE05 album look. Resolve any pending
Spring identity through the [Farm character workflow](farm-character-authoring.md#outside-character-intake).

## Author the full-body plate

1. Start the fitting from the exact approved VAR02 plate. Use it for the head-to-sole scale, body proportions,
   relaxed stance, and outfit cut. Use the wearer's selected identity plate for their face, eyes, hair, ears,
   tail, complexion, ornaments, and palette. When Garden Party supplies the identity and palette, crop the
   head and tail for generation and show the full approved plate in the reviewer. Leave the neck bare above
   the collar.
2. Match VAR02's collar points, V width and depth, and the junction of the two shirt fronts directly above the
   high knot. Match the rolled sleeves, crop height, and visible waist to the same plate. Recolor the checks,
   denim and hardware for the wearer while retaining the check scale and fabric contrast of the approved design.
3. Match the fitted denim shorts, short turned cuffs, waistband and standard front pockets. Keep the outer
   seams clean and the sides flush. Finish with sturdy closed lace-up work boots. Check the front knot, cuffs,
   stitching and fit at native resolution. Compare the neckline and knot to VAR02 at matching shoulder scale,
   then compare the full figures at matching ear-to-sole scale.
4. Save the native PNG, exact prompt and ordered reference paths and hashes under ignored `content/`. For shared
   comparisons, use `content/uma-farm/roster/outfit-reviews/farm-work/vNNN/candidate/manifest.json` with the wearer's
   board and actor ID, `variantId: "VAR02"`, and the pinned donor PNG as the `pattern`. Show the wearer's prior
   BASE05 or the approved identity plate used for the pass beside the trial. Keep the approved VAR02 plate
   available in the comparison for the garment and fit check.

The VAR02 verdict approves the shared design. Select each wearer's finished PNG for Base Art through the
[exact-image approval workflow](farm-character-authoring.md#design-and-review-the-baseline). Continue to use
`farm-work` for the matching expressions and any outfit-specific splash art.

## Farm Work Cooldown splash

Farm Work Cooldown pairs with BASE05 across all five boards in the requested scope. Use `outfit: "farm-work"`,
`sceneId: "farm-work-cooldown"`, and `expression: "tender"`. The standing fitting uses `farm-work.png` and
the splash uses `farm-work-cooldown.png`.

```powershell
pnpm farm:work --splash-queue
pnpm farm:work --splash-queue --board uma --tier 1
pnpm farm:work --splash --actor <actor-id> --board <board>
```

The queue verifies the [approved composition and fitting references](../content/uma-farm/work/farm-work/cooldown-splash.json)
and lists current Ranker placements. The actor lookup returns the wearer's exact approved BASE05 under
`references.farmWork`, the three shared references, and the character album path. Resolve a missing BASE05
approval before preparing that wearer's fitting. Carry forward any existing approved Cooldown splash by exact album hash.

### Prepare each wearer's temporary standing base

1. Start from the wearer's exact approved standing BASE05 PNG. Use the selected `temporaryBaseReference` for the
   splash-specific changes to the workwear. Keep the original standing scale, shoulder and hip proportions, face,
   hair, ornaments, ears, hands, tail, and boots. Limit the edit to the garments and compare the head with the
   approved plate at native scale. Preserve the approved head pixels in the temporary neutral.
2. Keep the original cropped plaid, collar, pockets, and rolled sleeves. Open the center and let the two existing
   tie ends hang separately. Match the denim cut, cuffs, hardware, and pockets. Use the fitting reference for the
   open waistband, lowered fly, and visible edge of the opaque low-rise swim layer beneath the shorts. Use the
   wearer's palette from their approved wardrobe. Compare the final standing PNG with both the wearer's BASE05
   and the selected fitting reference.
3. Save the fitting under `splash-art/farm-work-cooldown/working-base/vNNN/candidate/farm-work.png` in the wearer's
   album. Put the exact prompt, dimensions, SHA-256, approved standing source pin, fitting reference pin, and
   changes in the accompanying study. Keep this as a working reference for the splash. The standard BASE05
   continues to supply the album's Farm Work outfit.
4. Crop a neutral portrait from the exact temporary base. Author or fit the wearer's own Tender from that crop
   using the [expression workflow](farm-life-expressions.md#prepare-splash-references). Check the native eyelids,
   iris shape, fringe, mouth, jaw, and cheek flush against the crop and the wearer's approved acting. Use a fresh
   expression render from the crop when the existing layer introduces seams or shifts facial features. Record the
   temporary base hash, crop, portrait hash, and prompt or layer provenance. Use the locked Tender example as a
   guide for the acting.

### Render and review the splash

1. Start each splash fresh. Use the wearer's fitted temporary base for likeness, proportions, colors, and garment
   details. Use the matching Tender portrait for the eyes and small closed-mouth smile. Use the exact approved
   `compositionReference` for the tree-root support, camera, lighting, river, and full-body pose.
2. Match the frontal full-figure frame at seated eye height. The upper back and head rest into the broad tree
   roots, the hips and hands rest on the grass, and both knees are bent comfortably apart with both boots planted.
   Keep the face level and square to camera, with both pupils meeting the lens. The river is visible behind the
   tree on both sides. Preserve ear-to-boot framing, a single tail clear of the hands, and late-afternoon shadows.
   Paint small sweat beads or short trails at the temples and neck and use darker checks to show damp, opaque plaid
   around the collar and shoulders. Check the eye area for a clear Tender expression.
3. Inspect the native splash alongside the temporary base and the Tender crop. Check both planted boots, shoulder
   support, the camera gaze, each plaid tie end, and the position of the unfastened denim and the low-rise edge.
   Save a new `splash-art/farm-work-cooldown/vNNN/candidate/farm-work-cooldown.png` with the exact prompt, source
   roles and hashes, dimensions, gaze, and a versioned local review. Put board and tier review batches in the Farm
   splash review collection and link every candidate to its character album.
4. After exact-image owner approval, install the named PNG in the next `splash-art/vNNN/` album version using
   `<actor-slug>-farm-work-cooldown` as the stable asset ID. Record the source study, approval digest, scene,
   outfit and expression, and carry forward the other approved splash entries. Verify the selected PNG in the
   wearer's Splash Art tab.

For a revision to an existing standard Farm Work Cooldown selection, use the candidate version and the two exact
image digests. Add `--dry-run` to validate before installing. Run the install after owner approval of that candidate.

```powershell
pnpm farm:work --actor <actor-id> --board <board> --install-splash <vNNN> --approved-sha256 <candidate-sha256> --replaces-sha256 <current-sha256> --approved-on <YYYY-MM-DD>
```
