# Farm Garden Party authoring

Garden Party is a standard Farm wardrobe slot with the key `garden-party`. The 25 owner-approved full-body
looks serve as the official album selections for their wearers and the design references for the ranked roster.
Use this workflow for official Tier 1–4 batches on UMA, GEN, HSR, WUWA and ZZZ. Start from the [Farm character
workflow](farm-character-authoring.md) and keep cast, art, approvals and generation records in ignored normal
`content/`.

## Find the approved design and fit

The local `content/uma-farm/work/garden-party/style-library.json` is the exact-image register for five styles per
board. Each entry pins the variant ID, construction label, reference actor ID, album asset ID, native dimensions,
SHA-256 and review version. Style references resolve to the official full-body PNGs in the character albums.
`UMAVAR02` supplies the shared fit for all five boards. The five tabs on the
[Garden Party reviewer](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/garden-party) show progress
and earlier comparisons. Open the registered album PNG for the approved design used in a new study.

```powershell
pnpm farm:garden-party --check
pnpm farm:garden-party --styles --board uma
pnpm farm:garden-party --queue
pnpm farm:garden-party --queue --board uma --tier 1
pnpm farm:garden-party --board uma --tier 2 --spot 6
pnpm farm:garden-party --actor <actor-id> --board <board>
```

`--check` verifies the pinned review images, the official style PNGs and the current anchor album selections.
`--styles` lists the five exact local references on a board or all 25 across the roster. Use `--queue` with
`--tier 1` through `--tier 4` for an official batch. Actor or slot lookup resolves the exact Spring identity
plate, assigned design and shared fit plate. A lookup that reports **Awaiting approved Spring** goes through the
normal Spring intake first. Use the stable Ranker actor ID shown by `--queue` and label the study with the board,
tier, spot, Ranker revision and variant ID from the lookup.

Assign a new look by its **within-tier Ranker spot** on the wearer's own board. The sequence restarts in each tier.
The 25 style anchors retain their explicitly approved variant IDs, including the two early UMA approvals whose
design order differs from their Ranker slot order. Keep an already approved character outfit selected until its
replacement receives exact-image approval. Use the new Ranker placement when planning fresh work after a board refresh.

| Board | Spots 1 and 6 | Spots 2 and 7 | Spots 3 and 8 | Spots 4 and 9 | Spots 5 and 10 |
| --- | --- | --- | --- | --- | --- | --- |
| UMA | `UMAVAR01` | `UMAVAR02` | `UMAVAR03` | `UMAVAR04` | `UMAVAR05` |
| GEN | `GENVAR01` | `GENVAR02` | `GENVAR03` | `GENVAR04` | `GENVAR05` |
| HSR | `HSRVAR01` | `HSRVAR02` | `HSRVAR03` | `HSRVAR04` | `HSRVAR05` |
| WUWA | `WUWAVAR01` | `WUWAVAR02` | `WUWAVAR03` | `WUWAVAR04` | `WUWAVAR05` |
| ZZZ | `ZZZVAR01` | `ZZZVAR02` | `ZZZVAR03` | `ZZZVAR04` | `ZZZVAR05` |

## Author the full-body outfit

For a continuity pass on an existing album, follow the [Spring wardrobe comparison](farm-character-authoring.md#carry-spring-identity-across-the-wardrobe).
Use the wearer's Spring for identity and the current dress and assigned variant for outfit details. Omit human
earrings and extra personal jewelry. Keep the assigned Garden Party ribbon choker, matched to the dress palette.
Compare the tail against Spring behind the skirt, where its root should read from behind the pelvis and the
sweep should remain visible on the viewer's right.

1. **Start fresh from the wearer's approved Spring plate.** Use it for face, eyes, expression, skin tone, hair,
   ears, tail and character ornament. Define the wearer's primary cloth color, secondary tone, floral accents,
   trim and metal finish before rendering. Read their Spring and other approved identity art for the palette.
   Coordinate fabric, skirt print, belt or waist treatment, shoes and choker so the palette reads as one outfit.
2. **Use `UMAVAR02` for the common fit.** Match its bust scale, shoulders, waist and hips, thigh and calf scale,
   and relaxed stance. Keep knees tracking naturally over planted feet, with similar leg spacing and relaxed
   hands clear of the skirt. Compare poses at equal figure scale. As an alignment aid, the lower legs on the
   1086 × 1448 reference are about 120 px apart at centerline. Measure after matching scale, with room for
   natural posture. Use the approved fit to resolve apparent bust differences caused by padding, bodice tension,
   pose or the shape of the opening.
3. **Use the assigned variant for dress construction.** Keep its shoulder line, straps or sleeves, neckline
   shape, bodice seams, waist treatment, skirt shape and distinctive flower or accessory placement. A dress-only
   crop can communicate the construction without bringing the donor's face, body, palette or posture into the
   identity input. Render a coherent garden dress with light, free-flowing fabric and readable floral print,
   embroidery or appliqué. Retain deliberate features such as side flowers at the bodice where the reference
   uses them. Keep flowers visible at lineup size and avoid filling every trim with the same motif.
4. **Match neckline and skirt at shared scale.** Match the approved depth and amount of open neckline using
   `UMAVAR02` as a fit comparison, with the assigned design controlling the V, sweetheart, wrap or shoulder
   shape. Check the opening against the full approved lineup so changing depth does not change apparent body size.
   Use the reference's short hem at lower-palm height and above relaxed fingertips, roughly y=775–785 on the
   1086 × 1448 fit plate. Adjust for camera and figure scale. Keep that variant's natural flare, scallops, petal
   shapes, folds and floral placement intact. Use one simple close-fitting ribbon choker in a color that belongs
   to the wearer, with a small matching detail only where the design calls for it.
5. **Review the full plate and detail.** Keep ears to soles in frame with the established Farm studio light,
   background and linework. Compare normalized full plates against Spring, the design and `UMAVAR02`, then open
   the native PNG for face, hands, bodice edge, choker, floral detail and hem. Check the group lineup for dresses
   that converge on the same silhouette. If accumulated edits soften or warp the figure, re-author from the three
   pinned inputs. Use an unused version and preserve the native PNG, exact prompt, reference roles, paths and
   SHA-256 values, any crop coordinates, native dimensions and output SHA-256.

## Review and select the exact outfit

- Keep candidates in an unused version under the actor or the shared outfit study. For a five-tab comparison, use
  `content/uma-farm/roster/outfit-reviews/garden-party/vNNN/candidate/manifest.json`. The normal reviewer reads
  `schemaVersion: 1`, `outfit: "garden-party"` and `trials`. Follow the active version's schema. For each trial use
  the ranked `board` and `actorId`, the approved style donor's `patternBoard` and `patternActorId`, and the
  `variantId`, label and candidate PNG name and SHA-256. `pattern` and `current` are gallery media references with
  a `mount` and `path`. When an actor has no prior Garden Party, use Spring for `current` and set
  `currentOutfit: "spring"`. Keep the full-image comparison clickable. The standard Farm review template can
  supply a linked three-reference detail comparison per actor.
- To show a batch on the reviewer, verify the new version first and update that board's `boardVersions` entry in
  `active-review.json`. Carry forward other still-current trial rows on that board if building a cumulative lineup.
  Preserve earlier versions and the other board pointers. Keep candidate rows awaiting review until approval.
  Review status and album selection are separate operations.
- On approval, place the exact PNG in the actor's normal wardrobe collection and set it in the active
  `fullBodyAssets` or established shared `approved/manifest.json` `assets`, as appropriate for that album. Keep the
  stable album asset ID for a replacement and preserve older PNGs and records as history. Use `outfit: "garden-party"`,
  dimensions, `sha256`, `ownerApproved: true`, and `approval` with `status: "approved"`, `by: "owner"`,
  `on` as the approval date and `imageSha256` as the exact digest. Set
  `gardenPartyStyle: { "variantId": "<assigned variant>", "fitSha256": "<UMAVAR02 digest used>" }` on the approved row.
  Preserve the other outfit selections and Spring baseline entry if selecting a new active manifest.
- Reopen the actor's Base Art album and verify the approved Garden Party PNG and exact hash. Confirm
  `pnpm farm:garden-party --splash --actor <actor-id> --board <board>` resolves that very outfit. Update style-library
  pins only when the owner selects a replacement for a design anchor or the shared fit.

## Author splash art from Garden Party

```powershell
pnpm farm:garden-party --splash --actor <actor-id> --board <board>
```

Use the wearer's exact approved **Garden Party** PNG from the lookup. Its wardrobe digest and variant ID identify
the costume to reproduce. In the generation references, put the approved full-body outfit first, the wearer's
matching outfit-specific expression portrait second, and the approved scene or composition reference third. Read
the [Farm splash handoff](farm-character-authoring.md#shared-farm-art-after-the-base) and the game's scene brief
for the requested moment and expression. Confirm the expression composition is based on the current Garden Party
selection. If the approved portrait is missing or uses an earlier dress, [fit or author a matching working
portrait](farm-life-expressions.md#prepare-splash-references) and continue to the finished splash review.

The standard five-scene splash set has its own wardrobe and expression assignments. Use an explicitly selected
Garden Party scene brief and reuse its approved staging and references. Record the intended scene ID, moment,
expression, crop, lighting and camera in the study. Use the scene's native framing, generally 16:9 landscape for
Farm splash art. Carry across the wearer's face, body, floral placement, dress construction, skirt and choker in
the scene's perspective. Check the native splash against both the outfit and expression, especially pupils, gaze,
ear and tail roots, foreshortening and the visible garment. Give a group scene a separately verified wardrobe and
expression for each wearer. Apply the [camera gaze check](farm-character-authoring.md#camera-gaze-in-every-splash)
to the prompt and saved PNG for every wearer, including each flower-bed variant.

Keep versioned splash candidates with the actor's `splash-art/` workspace and group review pages under
`content/uma-farm/work/splash-art/`. Use the [Farm splash review template](templates/farm-splash-review.html) and
record the ordered reference paths and hashes, exact prompt, output dimensions and SHA-256. Review and approve
the exact splash PNG through the normal Splash Art album. The approved wardrobe reference stays the source for
future poses and outfits.

### Required flower-bed splash

Author `garden-party-flower-bed` for the official Farm roster, across UMA, GEN, HSR, WUWA, and ZZZ in Tiers 1–4.
Use the same scene for a DLC wearer when that placement is in scope. The queue follows current Ranker placements
across the character role albums. Filter by the requested tier when running a batch.

```powershell
pnpm farm:garden-party --splash-queue
pnpm farm:garden-party --splash-queue --board uma --tier 1
```

The queue returns the required scene, outfit, expression, head orientation, gaze, filenames, and the verified
composition reference from `content/uma-farm/work/garden-party/flower-bed-splash.json`. Resolve each wearer with
`--splash --actor <actor-id> --board <board>`. Put the wearer's approved Garden Party Base Art plate first, their
**Tender** portrait for the same exact outfit second, and the locked composition third. Use the approved Tender
portrait when it matches. Otherwise, prepare it as a working reference and include the expression in the finished
splash review.

Use the locked reference for the relaxed reclining pose, high oblique view, and warm dappled tree shade. The character
lies directly among the low flowers, with the full figure in frame, knees gently bent, one arm relaxed at the side and
the other hand near the skirt. Match the reference's frontal head pose. The character's whole face is square to the
overhead camera, with a level head, centered nose and chin, and both eyes looking into the lens. The planted bed
supports the figure throughout. Adapt likeness, build, ears and tail,
floral placement, skirt cut and fabric construction to the wearer's own references. Keep the 16:9 framing.

Name a new Base Art plate `garden-party.png` in its Base Art version. Save each splash candidate as
`garden-party-flower-bed.png` under the actor's `splash-art/garden-party-flower-bed/vNNN/candidate/` for local
review. Record the stable scene ID, outfit `garden-party`, and expression `tender` with exact reference and
candidate hashes. The composition lock applies to
the roster brief. Each character's finished PNG goes through its own review and exact-image approval.
