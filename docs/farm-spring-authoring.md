# Farm Spring wardrobe authoring

Spring uses the wardrobe key `spring` and the [shared ten-variant lineup](farm-seasonal-authoring.md). The Garden Party `UMAVAR01` supplies the shared figure fit. The pinned Spring `UMAVAR02` is the standing pose and short jacket benchmark. Use the [True Spring base standard](farm-character-authoring.md#true-spring-base-standard) for the first identity pass.

## Find the assigned design

```powershell
pnpm farm:spring --check
pnpm farm:spring --styles --board gen
pnpm farm:spring --queue
pnpm farm:spring --queue --board wuwa --tier 1
pnpm farm:spring --actor <actor-id> --board <board>
pnpm farm:spring --board zzz --tier 2 --spot 6
pnpm farm:spring --intake --actor <actor-id>
pnpm farm:spring --intake --board zzz --tier 2 --spot 6
pnpm farm:spring --intake --role elf --actor <actor-id>
```

Match the installed within-tier spot to `VAR01`–`VAR10` on every board. `--check` verifies the ten assignments, their exact images and statuses, and the locked fit references. `--styles` lists the shared references. Use `--queue` with `--tier 1` through `--tier 4` for an official batch. A pending master uses its verified mapped construction pattern, with the candidate identified separately.

`--intake` verifies both original images, loads the wearer's authoring notes and palette, and returns the assigned Spring design, shared figure fit, jacket reference, and locked construction references including the eye-and-nose crop. An unranked wearer uses their role brief and the [outside-character workflow](farm-character-authoring.md#outside-character-intake).

## Author the full-body Spring look

1. Use the wearer's approved Spring identity plate for face, closed-mouth neutral expression, eyes, hair, ears,
   tail, accessories and colors. Use the original profile and full-body references for a new wearer.
   Read their `character.json` and follow `authoringNotes`. When verified Summer art exists, compare its
   color balance and neckline against the assigned Spring design. Use the assigned Spring plate for the garment
   cut and any Spring-specific tailoring already selected by the owner.
   Follow the [Farm Uma ear and accessory rules](farm-character-authoring.md#design-and-review-the-baseline).
   Keep the Spring neckline free of standalone necklaces and chokers while preserving the garment's collar and trim.
2. Use the common figure fit for head scale, shoulders, bust, waist, hips and legs. Use the Spring
   jacket reference for its small open front, jacket side-hem placement and the lightly cropped top with more coverage than Summer. Use more covered footwear. Keep the jacket edges
   outside the neckline and the inner top readable between them. Compare the visible band between the finished
   crop hem and the waistband at matching body scale.
3. Match the assigned design's neckline width, depth and shape with the wearer's colors. Preserve its collar,
   wrap, halter or fold and adjust fabric and trim to the character. Keep the approved hem and tailoring of
   the separate skirt, skort or shorts. Render lightweight, visibly distinct outer and inner fabrics with clean
   seams. Study jacket sleeves and collar crossings at full resolution so the layers sit in the right order.
4. Compare the complete front-facing plate at matching scale and check the face and outfit at native size. Check
   eye color and gaze, the closed mouth, hair and ornaments, readable tail and relaxed hands, clean neckline,
   midriff, and full soles in frame. If repeated retouches soften the figure or distort seams, start again from
   the approved identity, design and fit references.

## Standard standing pose

Use the pinned red-jacket Spring `UMAVAR02` plate for the full-body standing pose. Record its exact image and
SHA-256. Use its hip, knee, ankle, and sole alignment together. Square the face and torso to the camera with level
shoulders and pelvis, relaxed arms, and visible hands. Distribute weight evenly, with both knees and toes facing
forward and both soles planted on the same horizontal line. Preserve the wearer's proportions and the assigned
outfit's footwear and hosiery.
Frame the entire figure on a plain studio background with room above the highest ear or accessory.

Apply the same footwear separation check to every standing Farm Base Art plate, across all boards and tiers.
Keep the stance narrow and balanced with a continuous visible gap between the inner footwear outlines from
ankles through soles. At native resolution, measure the narrowest forefoot gap between the two footwear
outlines. Require at least half the narrower forefoot's width. The pinned red-jacket plate has about a
two-thirds-shoe-width gap. Keep both feet pointing forward on parallel tracks and check that the gap still
reads at lineup scale. Adjust stance and leg alignment together while preserving the assigned shoe shape.

For front-facing bases, place the tail behind the pelvis and let it sweep toward the viewer's right. Keep the
sweep and taper readable beyond the leg silhouette at lineup size. Preserve the wearer's approved tail shape,
length, volume, and color.

Build each Spring reference as a fresh full-figure render from the wearer's identity, exact assigned outfit,
and locked pose. For a first draft, use the two verified originals and the pinned eye-and-nose crop. For a new
render of an approved wearer, compare the original palette and the current Spring identity before generation.
Compare the complete silhouette at matching scale, then inspect both legs at native resolution from hip to sole.
Check the kneecap, calf taper, ankle contour, continuous shading, weight on each foot, and the footwear gap.
Review the full figure, palette, and outfit before staging the new candidate.

## Check skirt and shorts construction

Describe the lower garment by its actual construction in the prompt. Check a skirt's center panel and hem for
continuous fabric, including where the panel bridges the thighs. Preserve a deliberate slit or overlap only when
the chosen design calls for it. A skort needs a distinct skirt panel over opaque shorts. Keep Spring shorts short
on the upper thigh and close-fitting through each leg opening. Check the closed rise, the visible inseam, and both
leg hems at matching scale across wearers. Keep the assigned cuffs, pocket shapes, closures, pleats, and material
when matching shorts length and fit.

## Review and select new art

Use one compact Spring reviewer per tier in UMA, GEN, HSR, WUWA, and ZZZ order. Use a focused comparison
page containing only changed wearers for a small correction pass.

[Tier 1 Spring](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-1/spring) · [Tier 2 Spring](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-2/spring) · [Tier 3 Spring](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-3/spring) · [Tier 4 Spring](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-4/spring)

Save the native PNG and exact generation prompt in an unused version under the actor or the normal shared
Spring review. Record the variant ID, board, tier, spot, Ranker revision, ordered reference roles, paths and
SHA-256, and output dimensions and SHA-256. Keep these records under ignored `content/`.

For shared trials, use the existing schema under `content/uma-farm/roster/outfit-reviews/spring/vNNN/candidate/`.
Use the wearer's current Spring plate for comparison and the pinned Spring jacket fit as the reference.
Update the matching board version in `active-review.json` after validating the candidate. Keep each new image
as a trial until the owner selects its exact version.

The [seasonal lineup](farm-seasonal-authoring.md#review-approve-and-select) controls design references. Selecting a new Spring identity in a character album follows
the [baseline selection workflow](farm-character-authoring.md#design-and-review-the-baseline). Preserve the stable
wardrobe asset ID and previous baselines, bind the owner's selection to the exact approved image, and record
`springStyle: { variantId, fitSha256 }` on the selected album asset. Refresh the Spring pin for that VAR when the owner approves an exact replacement as a shared design reference.
