# Quest seasonal outfits

Start with [Quest Character Art](http://127.0.0.1:4323/character-art/uma-quest) and the
[Quest character art workflow](workflows/uma-quest.md). The first wardrobe set follows Spring, Summer, Fall,
and Winter at a consistent studio scale in Quest's medieval high-fantasy setting.

## Intake and shared construction templates

1. Resolve the actor's stable Ranker ID, board, tier, and within-tier spot. Compare the finalized Platform export
   with `content/uma-quest/roster/cast/ranker-albums.json` and verify the indexed actor folder. The official queue
   is Tier 1–4 on UMA, GEN, HSR, WUWA, and ZZZ. Include DLC by owner assignment.
2. Open the actor's Base Art and read `character.json`, `base-references.json`, `active-study.json`, and the selected
   manifest. For a fresh wearer use the [same actor's approved Farm Spring](workflows/uma-quest.md#2-resolve-the-references)
   and both Ranker originals. Confirm SHA-256 and dimensions. Review the actor's written Farm `colorIdentity`
   and recorded identity details when available.
3. Use one shared Quest construction template per season for every actor. Select it by the requested season
   and open `content/uma-quest/work/<season>/construction-reference.json`. Verify the pattern PNG against the
   recorded version, path, SHA-256 and native dimensions. The [seasonal construction review](http://127.0.0.1:4323/uma-quest/work/seasonal/review.html)
   shows all four approved templates and links to the approved wearer lineup. The template governs the cut.
   The wearer's approved sources govern identity and material colors.

## Reference priority and color roles

| Reference | How to use it |
| --- | --- |
| Same wearer's original franchise full body and profile | Confirm distinguishing features, including hair shape, iris color, markings, and signature ornaments. |
| Same wearer's approved Farm Spring | Lead the first Quest likeness and palette check. Use it to judge hair roots, highlights, ends, ears, tail and skin under comparable studio light. Read written `colorIdentity` beside the image. |
| Same wearer's selected Quest Spring | Carry the approved Quest face, hair, proportions, pose, and cloth and leather palette into the other seasons. For a requested full-set draft before Spring is selected, label its use as provisional and recheck every season after Spring selection. |
| Shared Garden Party fit | Govern figure proportions, alignment, and standing scale. Verify the fit through the Farm resolver. |
| Shared Quest construction template for the season | Govern the neckline, sleeves, hem and layering, closure geometry, footwear cut and which surfaces can carry a facing, trim, or lining. |
| Same actor's approved Farm or Cyberpunk seasonal outfits | Compare how the wearer distributes colors through warmer and cooler outfits. Record a specific question for each comparison such as leather hue, accent placement, or cloth value. |

Before rendering, write the wearer's dominant cloth, inner top, lower cloth, primary accent, leather,
hardware, and winter lining. Map each to actual pieces in all four seasons. Check the largest areas together
at lineup scale. One wearer's top can stay in the same color family as the fabric weight changes. The season
can change how much of a signature color shows. Set each character's top and leather from their own identity
and allow lighter straps or deeper boot leather within that family. Keep a small accent recognizable if it
reappears as a facing, binding, cord, or larger panel.

Review the palettes beside the approved source. A change to the dominant cloth deserves a clear reason from
the wearer's palette. A hair correction, subdued trim, and a switch of dominant coat color are three distinct
art decisions. Describe what should visibly change before editing. The [pilot color study](http://127.0.0.1:4323/uma-quest/work/seasonal/review.html#colors)
shows matched Farm and Cyberpunk references, four Quest plates, and sampled fabric and leather colors. Treat
samples as rendered midtones, with lighting and material variation.

## The four plates

| Key | Shared construction template | Checks before review |
| --- | --- | --- |
| `spring` | [Curved-Front Coat and Offset Wrap](../content/uma-quest/work/spring/construction-reference.json) | Short fitted coat with elbow-length sleeves and curved open fronts. Check the deep V with a narrow ivory facing, two crossed laces, the narrow waist gap, the short Offset Wrap and closed lace-up boots. |
| `summer` | [Cropped Barmaid Bodice and Offset Wrap](../content/uma-quest/work/summer/construction-reference.json) | Jacket-free bodice with a higher crop, short gathered linen sleeves and cuff bands. Match the deep V, two crossed laces, wider waist gap, short Offset Wrap and crossed sandal straps. |
| `fall` | [Split Riding Coat and Offset Wrap](../content/uma-quest/work/fall/construction-reference.json) | Fitted open coat with a standing collar, full sleeves, dark turnbacks and split panels. Check the deep V, two crossed laces, bodice hem at the skirt waist, Offset Wrap, opaque tights and closed riding boots. |
| `winter` | [Shearling-Lined Riding Coat and Offset Wrap](../content/uma-quest/work/winter/construction-reference.json) | Long riding coat with shearling lapels, cuffs and hem, horn toggles and a quilted lining. Check the deep V with narrow piping on the cable knit, the heavier Offset Wrap, uninterrupted tights, lined boots and room for the tail. |

The Offset Wrap has a short, rounded overlap with one embroidered diagonal facing,
a narrow bound hem and a low-profile hip clasp. Match the lowest point of the hem to the seasonal PNG.
Render medieval woven cloth, hand-finished hems, cord or horn fastenings, and leather that fits the season.
Preserve the approved neckline and waist exposure. Use the exact reference opening on Fall and Winter,
with warmth expressed by sleeves, coat length, lining, tights and boots.

## Author and compare

1. Render Spring first from the approved Farm likeness and the Quest construction pin. Use simple warm-ivory
   studio lighting and a full-front pose. Keep a clear ear-to-sole margin, visible relaxed hands, level stance,
   and full footwear. For a wearer with a tail, keep its root readable behind the pelvis.
2. Follow the seasonal master at its native framing. For the current set, the plates are `1024 × 1536`.
   Match figure height and landmark alignment across the lineup. A localized garment or color adjustment
   can start with the exact prior image. If repeat edits soften eyes, shift hair color, or deform a cut, start
   a fresh render from the pinned identity, fit, and construction sources.
3. Save a fresh `roster/franchise-cast/<actor-id>/vNNN/candidate/` with the native `<season>.png`,
   `study.json`, exact `prompt.txt`, and an individual `review.html`. Record actor, Ranker revision, placement,
   season key, shared construction reference, ordered generation input roles and pins, candidate size and
   SHA-256. Record crop bounds and hashes for any separate detail reference.
4. In `work/seasonal/<actor-id>/`, maintain a brief with assignment, shared pins, prior selections
   and open questions. Link the four actor-local candidates in Spring–Winter order on a common-scale review
   page. Pair revisions with the current selection. Offer a full-size PNG and face, garment, and footwear
   comparison wherever those details decide the verdict.
5. For a single-season tier selection, use one full-body plate per wearer at matched standing height.
   Label each with the wearer and exact candidate version, and link the plate to the native PNG. Keep
   reference plates and detail checks in the study reviews.

| Review check | What to inspect |
| --- | --- |
| Same wearer | Align eyes and shoulders. Compare complexion, iris tone, face, age read, hair color including highlights, ear shape, tail mass and existing ornaments. |
| Same body and camera | Check hand height, elbow and knee placement, waist level, scale, the sole line, and breathing room. Inspect questionable overlaps at native size. |
| Faithful cut | Compare neckline depth and width, sleeve length, open coat edges, waist gap, garment family, seams, skirt and coat hems, cuffs, and footwear. |
| Connected seasons | Read Summer as the lightest outfit and Spring as its added layer. Check Fall and Winter weight, visible linings, separate underlayers, and a stable palette in the same light. |
| High-fantasy finish | Check believable fabric weight, functional fastening, restrained trim and visually coherent materials. Inspect for items borrowed unchanged from a modern or technological wardrobe. |

## Lock the wearer and hand off

1. Record the owner's exact selection for each season, including its scope, candidate version, SHA-256,
   and date. Use a fresh active manifest containing the entire approved wardrobe. Copy retained and selected
   PNGs byte for byte when the manifest needs local relative paths. Preserve stable asset IDs and historical
   study links. The wearer approval and the shared construction approval remain separate records.
2. Register Spring through Winter as distinct `fullBodyAssets` rows. Use a stable ID such as
   `example-actor-spring`, the outfit key, readable title, native size, hash, `ownerApproved`, and the dated
   `approval` with its matching hash. Set `baseline: true` on the new wearer's Spring. Verify the complete
   inventory and then update `active-study.json`.
3. Reopen the actor's **Seasonal Outfits** group and verify the displayed PNG bytes against each approval.
   Run `pnpm quest:albums --dry-run`, `pnpm quest:albums`, then `pnpm quest:albums --check`. Verify that
   Expressions, Splash Art and Sprites point at the exact selected outfit IDs and hashes.
4. In the batch brief and comparison page, identify the selected, declined and pending studies. Start downstream
   work from the approved outfit in scope. Platform publishing follows a separate owner instruction.
