# Farm Summer authoring

Summer uses the wardrobe key `summer`, the [shared ten-variant lineup](farm-seasonal-authoring.md), and the Garden Party `GROUP-1VAR01` figure fit.

## Find the assigned design

```powershell
pnpm farm:summer --check
pnpm farm:summer --styles --board group-1
pnpm farm:summer --queue
pnpm farm:summer --queue --board zzz --tier 1
pnpm farm:summer --actor <actor-id> --board <board>
pnpm farm:summer --board gen --tier 2 --spot 6
```

Match the installed within-tier spot to `VAR01`–`VAR10` on every board. `--check` verifies the ten assignments, their exact images and statuses, and the locked fit references. `--styles` lists the shared references. Use `--queue` with `--tier 1` through `--tier 4` for an official batch. A pending master uses its verified mapped construction pattern, with the candidate identified separately.

Actor and slot lookups also return the wearer's approved Spring identity, palette, figure fit, and current Summer album image when available. Start with the [Spring identity workflow](farm-character-authoring.md#outside-character-intake) when the wearer is awaiting approved Spring.

## Author the full-body outfit

1. Open the wearer's approved Spring plate and `character.json`. Use Spring for the face, eyes, expression,
   skin tone, hair, ears, tail and identity accessories. Follow the wearer's `authoringNotes`. Apply their
   primary and secondary colors to the cloth, trims, hardware, belt and footwear so each look reads as the wearer.
   Carry over the approved hair and horse-ear ornaments from the [True Spring base](farm-character-authoring.md#true-spring-base-standard).
   Keep Summer bases free of human earrings and standalone necklaces or chokers. Preserve the Summer garment's own collar and trim.
2. Use the pinned Garden Party fit for head scale, shoulders, bust, waist, hips, legs and natural standing
   posture. Keep a relaxed stance, consistent figure scale and full framing from ears to soles. Compare pose
   and proportions at equal scale. Carry over the [Spring tail position](farm-spring-authoring.md#standard-standing-pose)
   and check that the full sweep and taper read beside the leg.
3. Use the assigned Summer design for garment construction and coverage. Match the approved neckline depth and
   width at equal figure scale while preserving the specific V, wrap, fold, open collar or halter shape.
   Keep the design jacket-free. Match the reference's high crop with a finished hem and a clearly visible band of waist above the separate
   waistband. Compare the gap at lineup scale. Keep ties and plackets clear of that gap, and carry forward the
   distinct wrap, knot, collar or zipper construction from the pinned design.
4. Keep shorts short and close through the thigh, with the assigned cuffs, pockets or ties. Keep short skirt
   hems in the upper-thigh range while retaining the panel, wrap, pleat or pocket construction. Preserve the
   assigned summer-weight fabric and tailoring. Use the design's sandals or other less covered footwear.
5. Compare the full-body result with the three pinned references and open the native PNG for detail checks.
   Check construction, coverage, stance, face, hands and visible hems. If repeated edits soften the plate or
   alter its anatomy, re-author from Spring, the exact assigned variant and the fit plate.

Before a Summer rework, compare each assigned design with the newly selected Spring plate for the same wearer.
Carry forward approved fit and construction corrections that apply to both seasons. Keep the Summer top,
closures and fabric unless the owner requests a new design. When a shared lower garment changes, render the
updated reference wearer first and use that exact cut for the other assigned wearers in the review.

## Review and select a new Summer look

Save in a new version under the actor or the shared Summer review. Record the ranker revision, board, tier,
spot and variant ID, the exact image references with roles, paths and SHA-256, the generation prompt, and
the output dimensions and SHA-256. Keep those records under normal ignored `content/`.

For shared trials, follow the active Summer manifests under
`content/uma-farm/work/outfit-reviews/summer/vNNN/candidate/`. Keep `outfit: "summer"`, the actor and
pattern IDs, the current Summer or Spring comparison, and the exact candidate PNG on each trial row.
Update the selected board version in `active-review.json` after validating the new version. Keep the other
boards and the pinned approvals available.

Album selection uses the normal exact-image approval workflow. On owner approval to select the outfit for the
character album, keep its stable wardrobe asset ID and select the approved PNG in the album's normal manifest.
Record its exact approval hash and `summerStyle: { variantId, fitSha256 }`. Keep the previous image and approval
in the manifest's existing history. The actor lookup shows the active album image as `currentSummer` alongside the
pinned design. Update a [shared Summer pin](farm-seasonal-authoring.md#review-approve-and-select) when the owner approves an exact replacement for that VAR.
