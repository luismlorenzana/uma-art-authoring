# Farm Dinner authoring

Use one shared set of five approved Dinner gown patterns across UMA, GEN, HSR, WUWA, and ZZZ. The
[approved Dinner review](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/dinner?board=uma) supplies the exact
garment references. The normal local register at `content/uma-farm/work/dinner/style-library.json` pins the five approved
PNGs and the `UMAVAR02` fit plate by path, dimensions and SHA-256.

| Variant | Within-tier spots | Construction |
| --- | --- | --- |
| `VAR01` | 1 and 6 | Bias-cut satin cowl with a high slit |
| `VAR02` | 2 and 7 | Fitted halter with a navel-length V keyhole |
| `VAR03` | 3 and 8 | Satin wrap with a low draped V and a gathered hip |
| `VAR04` | 4 and 9 | Three-quarter sleeves, deep plunge and slim belt |
| `VAR05` | 5 and 10 | Off-shoulder sweetheart with a gathered skirt and side slit |

Assign the variants in order by within-tier Ranker spot and repeat the sequence every five slots. The sequence starts
again in each tier on each board. The five reference wearers keep their exact approved looks.

```powershell
pnpm farm:dinner --check
pnpm farm:dinner --queue --board gen --tier 1
pnpm farm:dinner --actor <ranker-id> --board <board>
```

`--check` verifies all five approvals and both the garment and shared-fit image pins. Use `--queue` with
`--tier 1` through `--tier 4` for official assignments. The actor lookup resolves the wearer’s approved Spring plate, assigned gown reference, common
fit, and current album Dinner look for comparison.

Use the **wearer’s Spring plate** for face, head scale, hairstyle, ears, tail, ornaments and palette. Use the **assigned
gown** for neckline, straps or sleeves, waist construction, drape and slit. Use **UMAVAR02** for shared proportions,
stance and framing. Use the same plain studio background as the approved full-body gown references for Dinner Base
Art. Adapt cloth, lining and hardware to the wearer’s colors. Preserve the assigned gown’s neckline, high slit, secure
opaque construction and full-length silhouette. Start anew from the pinned references when an edit stops matching
the wearer’s Spring plate.

Save versioned candidates, exact prompts and reference hashes in ignored content. Show them in the wearer’s tab of
the [Dinner reviewer](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/dinner) with their assigned `variantId`,
the pinned donor as the pattern, and the current Dinner outfit for comparison. Follow the
[Farm character approval workflow](farm-character-authoring.md) before selecting the wearer’s exact PNG in the album.
Use the `dinner` outfit key for downstream expressions and splash art.

## Dinner Garden Date splash

Use the nighttime Orchard Bench scene for `dinner-garden-date`. The local lock at
`content/uma-farm/work/dinner/garden-date-splash.json` pins the exact owner-approved PNG with its approval record.

```powershell
pnpm farm:dinner --splash-queue --board uma --tier 1
pnpm farm:dinner --splash --actor <ranker-id> --board <board>
```

Resolve the wearer's gown and use that exact image first, a matching Tender portrait second, and the locked composition
third. For the five registered reference wearers, use their exact approved reference or their selected album plate
for the registered variant. For other wearers, use the approved Dinner image in their character album. Record the
resolved wardrobe image and hash, and record the assigned pattern separately when the selected image has no registered
variant. Use the [expression fitting workflow](farm-life-expressions.md#prepare-splash-references) to prepare a working
Tender portrait when the approved expression is fitted to a different gown.

Keep the full figure in a 16:9 frame with the ears, headwear, gown hem and shoes in view. Seat the wearer on the orchard
bench, with a slight forward lean, one hand near the knee and the other on the bench. Keep the face level and square to
the camera, with both visible eyes looking directly into the lens. Reuse the painted orchard setting, the dinner
table to the side, cool moonlight and warm lantern light. Preserve the wearer's own gown, silhouette and accessories.
Review the [camera gaze](farm-character-authoring.md#camera-gaze-in-every-splash) on the saved PNG.

Save `dinner-garden-date.png` in the actor's `splash-art/dinner-garden-date/vNNN/candidate/` folder. Record exact inputs,
prompt, dimensions and SHA-256, and use the [Farm splash review template](templates/farm-splash-review.html).
Put tier studies under `content/uma-farm/work/splash-art/` and record owner approval for each exact PNG before adding it
to the character's approved Splash Art album.
