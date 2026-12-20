# Farm seasonal VAR01–VAR10

Spring, Summer, Fall, and Winter share ten variants across UMA, GEN, HSR, WUWA, and ZZZ. Use the **within-tier spot** from the installed Ranker roster. Spot 1 uses `VAR01`, spot 6 uses `VAR06`, and spot 10 uses `VAR10`. The sequence starts at `VAR01` in every tier on every board. Tier 1–4 are the official run. Include installed DLC placements only when the owner scopes them.

## Resolve the design and wearer

1. Confirm the actor's stable Ranker ID, board, tier, spot, and installed franchise revision. Use the [shared Ranker intake](workflows/authoring.md#verify-the-ranker-placement).
2. Run `pnpm farm:<season> --check` before a batch. Then run `--queue --board <board> --tier <1-4>` and resolve each wearer with `--actor <actor-id>` or `--board <board> --tier <tier> --spot <1-10>`. `--styles` lists ten variants. An optional board filter is accepted for compatibility with existing commands and returns the same shared set.
3. Use `variantId` for the assignment, `sourceVariantId` for the mapped legacy design, and `lowerGarment` for the season's construction. Use the returned `pattern` from the season's design reference. `referenceStatus: pinned` uses the owner's exact new reference PNG. `referenceStatus: awaiting-owner-review` supplies the verified mapped pattern for construction and labels the new candidate separately. Match the assigned garment family and season rules when adapting a mapped pattern.
4. Use the wearer's own approved [True Spring BASE01](farm-character-authoring.md#true-spring-base-standard) for likeness, proportions, pose and expression. For a first Spring base, run `pnpm farm:spring --intake --actor <actor-id>` and use the checksum-pinned originals and locked Spring construction references. Apply the wearer's `character.json` authoring notes and written `colorIdentity` where available. Use that palette for shell, lining, knit, lower garment, trim, hardware and footwear. Treat the garment master as the cut reference and the returned shared fit and season benchmark as fit references.

The ignored register at `content/uma-farm/work/spring/uma-t1-pinned-seasonal-lineup.json` owns the assignments and contains the four-season reviewer path. Each row records the reference wearer, mapped source ID, garment family, and each season's exact approved pin or pending candidate. The season `style-library.json` files supply historical approved construction sources and the common fit references. In the Local Art Gallery, open **Four-season lineup** from Farm's outfit reworks. Use the season comparison tabs and **Color notes** for focused review.

## Apply the four seasonal cuts

| Season | Outer layer and top | Lower garment and footwear |
| --- | --- | --- |
| [Spring](farm-spring-authoring.md) | Small open jacket and lightly cropped top, with a visible waist band | Fitted shorts or the assigned skirt, with more covered shoes |
| [Summer](farm-summer-authoring.md) | Jacket-free, higher crop with a finished hem and the assigned neckline | Fitted shorts or the assigned skirt, with open or less covered footwear |
| [Fall](farm-fall-authoring.md) | Longer-sleeved open outer layer, keeping the separate top and its neckline readable | Tapered trousers for the shorts family or a skirt over opaque tights, with closed shoes or boots |
| [Winter](farm-winter-authoring.md) | The exact pinned coat silhouette and hem, open over the knit | Lined tapered trousers for the shorts family or a skirt over continuous opaque tights, with covered winter boots |

All ten variants keep their garment family across seasons. Five use skirts, including the approved panel or skort construction where applicable, and five use shorts in warm seasons and trousers in cold seasons. Check closures, linings, finished hems, footwear, hands, and clear separation between the tail and garment at native resolution.

## Review, approve and select

1. Save the candidate, complete generation prompt and study in a new ignored album version. Record the Ranker placement and revision, season, shared `variantId`, legacy source ID, wearer palette reference, ordered image roles, paths, dimensions and SHA-256. Compare against the intended design and the wearer's prior approved season plate or Spring BASE01.
2. For a new shared master, mark the season `awaiting-owner-review` with its version, candidate and study. When the owner approves the exact PNG for the lineup, record owner approval and its `imageSha256` on the exact outfit record and set that season's register entry to `pinned` with its `pattern`, approval, version and study. Keep the previously reviewed versions and update the four-season reviewer to show the exact pin. Verify with the season's `--check` and reopen the reviewer.
3. Apply a separate [album selection](farm-character-authoring.md#design-and-review-the-baseline) when the owner selects a candidate as the wearer's current outfit. Keep the stable wardrobe asset ID and record the shared `VAR01`–`VAR10` in the matching `springStyle`, `summerStyle`, `fallStyle` or `winterStyle` metadata with `fitSha256`. An earlier approved album plate keeps its style ID and approval. Expressions, splashes, sprites and downstream universe references use the corresponding selected album image. Publishing requires the owner's instruction.
