# Character Art workflow comparison

This review covers intake, wardrobe, approval, Expressions, Splash Art, Sprites and delivery in Uma Farm and
Uma Cyberpunk. Quest starts with its four seasonal bases and uses the same separation of identity, fit,
construction, and approved art. The [Quest workflow](uma-quest.md) and [seasonal guide](../quest-seasonal-authoring.md)
carry the operating instructions.

## Wardrobe authoring and album organization

Use the [shared Base Art outfit slots](authoring.md#base-art-outfit-slots) when comparing the wardrobes.
Date 04 · Outing pairs Farm's Garden Party, Cyberpunk's Biker, and Quest's Night Ball by their role in the
date wardrobe. The table below describes how those slots are authored and registered in each game's albums.

| Area | Uma Farm | Uma Cyberpunk | Uma Quest |
| --- | --- | --- | --- |
| Ranker scope | Five franchise boards and Tier 1–4 official work. The intake reports actor, placement, assigned cut, and approved pins. | Same boards and tiers. The stable ID resolves crew, boss, or lieutenant storage and manifest fields. | Use the installed actor ID and canonical actor folder. Check Platform revision and placement. Scope DLC through the brief. |
| First identity | Spring `BASE01` uses both originals, a shared body fit, studio references, and an exact Spring cut. | Spring `01` uses the wearer's approved Farm Spring, originals, shared Garden Party fit, and its own cut. | Quest Spring uses the same wearer's Farm Spring with original identity cues, shared body fit, and a Quest Spring construction pin. |
| Later identity | The same wearer's approved Spring supplies pose, equine features and colors. | Local Base Art 01 supplies likeness and palette for 02–05, 07–09, and 11. Local 06 starts from the exact approved 05. | The same wearer's approved Quest Spring supplies identity, fit and palette for the remaining seasons, Date Outfits, and Combat. |
| Shared seasonal cut | Within-tier spots map to `VAR01`–`VAR10`. One variant maintains its garment family across four seasons. Shared pin approval and wearer selection are separate. | Seasonal Outfits uses one shared construction reference per look, 01 Spring, 07 Summer, 08 Fall, and 09 Winter. | Every actor uses the same construction template for a given season. Template names follow the season and cut. The four templates share a skirt family. |
| Combat construction | Magical Girl `BASE07` and Magical Girl Awakened `BASE08` each pin a construction master and a wearer approval. | Numbered Combat looks 05 and 06 have distinct references and approvals. | [Knight Armor and Knight Awakened](uma-quest.md#knight-armor-combat-pair) use separate wingless and arcane-wings construction pins, stable outfit keys and exact per-form approvals. |
| Workwear | `BASE05` Farm Work uses the tied shirt, cuffed shorts and work boots from the approved shared cut. | `BASE11` Mechanic Work pins the cropped vest and fitted short bottoms under Date Outfits. | [Mining Work](uma-quest.md#mining-work-date-outfit) uses a cropped leather vest, separately buttoned wool breeches and folded-cuff boots under Date Outfits. |
| Seasonal fit | Layering, waist and lower garment are reviewed across one seasonal lineup, with native-scale checks for seams and shoes. | Crops test crossover geometry, coat panel symmetry, stocking reveal and winter footwear near the exact master. | Use full-body comparisons, then matched crops of neckline, coat edges, hem, hair and boots. Check that Fall and Winter coverage increases without closing the approved opening. |
| Palette | Written `colorIdentity` and Spring govern per wearer. The same signature color can move from shell to trim or an inner layer. | 01 governs the wearer's material palette. Each construction pin determines where its panels, accents and fastenings sit. | Document the wearer's dominant, inner, and lower cloth, leather and accents. Review the proportions of those colors against the approved sources and the complete set. |
| Album groups | Seasonal Outfits, Date Outfits, Combat, and Other Base Art. Garden Party ends Date Outfits. | Same group order. Seasonal Outfits pairs 01 with 07–09. Biker ends Date Outfits. | Same group order. Night Ball ends Date Outfits. Other Base Art holds selected legacy outfits. |
| Selection model | A local Base Art version holds selected inventory, with style metadata and exact per-outfit approvals. | Role approval collections hold stable numbered looks and retain prior approvals in `previousAssets`. | The active actor inventory carries all approved Base Art rows. Per-outfit study and master records keep their own source versions and checksums. |

Source workflows and gallery conventions are documented in
[Farm character authoring](../farm-character-authoring.md), [Farm seasonal authoring](../farm-seasonal-authoring.md),
[Farm Work](../farm-work-authoring.md), [Cyberpunk Mechanic Work](uma-cyberpunk.md#mechanic-work),
[Farm magical transformation bases](../farm-magical-transformation-authoring.md),
[Cyberpunk first complete Base Art set](uma-cyberpunk.md#create-the-first-complete-base-art-set), and
[Cyberpunk Seasonal Outfits](uma-cyberpunk.md#seasonal-outfits).

## What to carry into a Quest brief

- **One role per reference.** Originals confirm distinguishing features. The wearer's approved Spring establishes
  identity and palette. The common fit sets the standing pose and proportions. A locked outfit plate establishes
  garment geometry. A scene plate controls pose, camera and staging. Record a file, role, native size,
  SHA-256 and asset ID where available for each input.
- **Reusable construction with wearer-specific colors.** Farm demonstrates stable variants across tiers and boards.
  Cyberpunk demonstrates transferring different climate cuts from a single approved studio baseline. In Quest,
  lock the shared cut separately from the wearer, and assign shell, lining, lower cloth, leather and trim from
  the wearer. Compare the dominant color areas before relying on small swatches.
- **Review at matching stature and in the native image.** Start with pose and garment silhouette, then inspect face,
  hair and ear details, neckline, waist joins, hem, boots and tail attachment. Use an ordered season lineup and
  paired before-and-after for revisions. Record what a cut, color, or identity correction is meant to change.
- **Version evidence at each selection.** Save the exact native candidate and source inputs with the study.
  Record the owner's precise approval scope and byte hash. The same shared pin can serve many actors.
  Each transfer and each downstream output earns its own selection. Reopening the local album verifies the
  specific selected bytes.
- **Batch organization around the next decision.** A shared brief lists scope, stable placements and assignments,
  approved references, candidates awaiting review, and the next check. Farm's active review queue and outfit
  closeout distinguish unfinished reviews from completed ones. Cyberpunk's first-set checklist and approval
  collections show how to resume a partial album. Quest uses the actor's active inventory and the batch brief.

In the [matched seasonal color study](http://127.0.0.1:4323/uma-quest/work/seasonal/review.html#colors),
five Tier 1 wearers across the five boards supplied 40 approved Farm and Cyberpunk examples. Cyberpunk often
preserves an inner-top color across the climates. Farm sometimes shifts a signature color between garment areas.
Footwear families vary by wearer and by universe. In the Quest pilot the approved choice kept the source wearer
recognizable and used smaller material adjustments. The same review links to the declined alternative with
larger coat color changes. Both observations inform the palette review
without creating a global ivory top, shoe color, or coat palette.

## After the Base Art selection

| Category | Farm practice | Cyberpunk practice | Quest handoff |
| --- | --- | --- | --- |
| Facial Expressions | Crop Neutral from the exact outfit. Review finished outfit-specific acting before packaging fitted face layers. Keep a compatible game fallback when required. | Reuse a proven compatible layer only with a verified neutral and measured placement. Review the finished portrait and deliver a tile or whole PNG as needed. | Pin the chosen outfit's exact PNG. Crop its Neutral, review acting at native and dialogue scale, and keep output byte and decoded RGBA hashes. Use a fitted tile when its composite matches the approved portrait, or the flattened portrait where needed. |
| Splash Art | Use the outfit, matching acting reference, and locked scene or pose. Outfit guides provide concrete scene and gaze checks. | Prepare the expression-correct full-body plate and then author the fresh scene from its exact same-ID composition master. Verify camera, pose, gaze, limb contacts and wardrobe. | Specify the scene, outfit, acting, camera, gaze, light and support points. Use the exact approved outfit and acting first, and a Quest composition master when established. Review silhouette, contact, costume details and lighting from the finished scene. |
| Sprites | Review individual sprites or sheets in their own category, with recorded pose, direction and frame layout. The category and gameplay pack have separate contracts. | Gameplay kits specify every authored view and cel, anchors, palette isolation, timing, equipment and complete bundle verification. | Specify the actual target before drawing. Review scale, foot or ground anchors, transparency, directions and frames. Register the approved image or sheet in its own section. Adopt a runtime export recipe when Quest supplies it. |
| Delivery | Local album, Platform Character Art, and game/master-data release have distinct checks. | Local approved wardrobe and sprites have exact hash readback before platform or game delivery. | Confirm local links, approved bytes and derived outfit pins first. Use a local publication plan for validation and the Quest publisher for an owner-scoped Platform delivery. |

The [portrait-first workflow](portrait-first-expressions.md), [Farm Expressions](../farm-life-expressions.md),
[Cyberpunk Expressions](../cyberpunk-expressions.md), [Farm splash scene rules](../farm-character-authoring.md#shared-farm-art-after-the-base),
[Cyberpunk Splash Art](../cyberpunk-character-splash-art.md), [Farm Sprites](../farm-character-sprites.md) and
[Cyberpunk Sprites](../cyberpunk-combat-sprites.md) describe those practices in detail.

## Repo and gallery implementation

- Quest uses per-actor Base Art and three independent downstream active selections. `pnpm quest:albums` verifies
  the approved Base Art files and refreshes the exact downstream outfit pins. Active downstream manifests and
  review versions remain their own records.
- The gallery groups Quest Base Art using the four seasonal keys and the manifest group on Date and Combat
  entries. Seasonal plates display in calendar order.
- Use Quest's own art direction for seasonal tailoring, Date Outfits, Combat, expressions, scene composition and
  gameplay sprites. Farm's scene-wide gaze rule, Cyberpunk's standalone choker policy and fixed combat kit,
  and other games' wardrobe numbers are defined in their own references and contracts.
- Keep the current session prompt and any cast-specific reviewer, pins, approval evidence, and generative
  history under ignored `content/`. The [shared workflow](authoring.md) defines the boundary between local
  approval, Platform delivery, and release integration.
