# Uma Farm

Use `content/uma-farm/roster` for the ranked cast and character art. Use the existing authoring conventions in the
[Farm workflow](../farm-character-authoring.md), [sprites](../farm-character-sprites.md), [expressions](face-emotes.md),
and [shared duos](../duo-splash-authoring.md). Farm has no separate published Enemy Art board. Its existing imported
side cast belongs to the character authoring workflow. The separate `content/uma-farm/enemies` directory is reserved for
game-specific enemy authoring if that workflow opens. Use `content/uma-farm/work` for shared plans, reviews, splash studies,
and publication staging. Preserve the established outfit and expression keys during publishing.

Start at [Farm Character Art](http://127.0.0.1:4323/character-art/uma-farm). The official run follows Tier 1–4
across UMA, GEN, HSR, WUWA and ZZZ. Use the [Ranker intake](authoring.md#verify-the-ranker-placement) to check
the live placement and local album. DLC work follows the owner's batch scope. This roster is the placement source
for new Farm art. The story household, existing sprite starter set and paired splashes have their own membership.

Start a new Farm character with the [True Spring base standard](../farm-character-authoring.md#true-spring-base-standard).
Run `pnpm farm:spring --intake --actor <actor-id>` to verify the original full body and profile, load the author's
identity notes, and resolve the assigned style and locked construction references before a first draft. Add
`--role <uma|human|elf|devil|angel>` for a wearer in a role album.
Use the exact selected Spring PNG as the wearer's identity reference for later Farm wardrobe and expression work.

Use [Face-relative Balanced](face-emotes.md) to author one emote set per actor from the approved Farm Spring Base Art.
Select the approved PNGs in the actor’s `dialogue-portraits/emotes/index.json`. Use the same set across the actor’s Farm wardrobe.

Apply the [camera gaze check](../farm-character-authoring.md#camera-gaze-in-every-splash) to every Farm splash
prompt and every saved candidate before local review.

Check the [local outfit splash authoring queue](../../content/uma-farm/work/splash-art/outfit-splash-backlog.md)
for the next outfit and open authoring work. Record new splash decisions there and keep each image's approval in
its character album.

Use the [active outfit review queue](../../content/uma-farm/work/splash-art/active-review-queue.json) when preparing
an outfit or splash review in another session. Build pending review pages from its open rows. The
[outfit art closeout](../../content/uma-farm/work/splash-art/outfit-art-closeout.json) records the exact approved album
PNG hashes and any continuity decisions to retain an approved splash. Carry those decisions across sessions.
The per-outfit `--splash-queue` commands list ranked placements and composition references. For already approved
art, use the album and coverage page. When the owner requests a revision, open a review for the new candidate
version. Pass `--tier 1` through `--tier 4` explicitly when planning an official batch because some tools still
return DLC placements by default. Verify the owner-approved selection in Base Art before starting an outfit's
expressions, splash or sprite. For authorized Platform delivery, follow the [Farm publishing runbook](../farm-life-publishing.md).

Use the [shared Base Art slots](authoring.md#base-art-outfit-slots) to order Farm briefs and comparisons.
Seasonal 01–04 are Spring through Winter. Date 01–04 are Pajamas, Swimsuit, Farm Work, and Garden Party, in that
order. Combat 01–02 are Magical Girl and Magical Girl Awakened. Wedding is Other 01. Follow the
[Farm `BASE01`–`BASE10` album sequence and outfit naming convention](../farm-character-authoring.md#name-new-outfit-art)
when you register new Base Art plates and outfit splashes.

Use the [Garden Party wardrobe and splash workflow](../farm-garden-party-authoring.md) for the five approved styles
per board, shared fit and ranked outfit queue. `pnpm farm:garden-party --check` verifies the local reference library.
The four retired night art categories are in
`content/uma-farm/archive/work/retired-night-art/`. Use regular Spring art for household visits, birthdays and anniversaries
and regular Wedding art for the wedding night. The [required flower-bed splash](../farm-garden-party-authoring.md#required-flower-bed-splash)
uses each Farm character's approved Garden Party Base Art and Tender emote. List the full roster with
`pnpm farm:garden-party --splash-queue` and filter to the requested board and tier for an official batch.

The local standard wardrobe has a ten-outfit cap. The [magical transformation bases](../farm-magical-transformation-authoring.md)
occupy Combat slots `BASE07` and `BASE08` for every character. Run `pnpm farm:transformation --check` to verify
both construction references. The earlier [Kimono](../farm-kimono-authoring.md) and [Dinner](../farm-dinner-authoring.md)
studies retain their plates, splashes, and approvals for historical review.

Use the [Farm pajama workflow](../farm-life-night-wardrobe.md) for the single shared `VAR` base and bedroom splash.
`pnpm farm:pajamas --check` verifies the shared references under **Outfit reworks → Pajamas · VAR**.
Select each wearer's approved standing plate in **Base Art → Date Outfits** and her matching scene in **Splash Art**.

Use the [Farm swimsuit workflow](../farm-swimsuit-authoring.md) for the single official VAR04 design across all boards.
`pnpm farm:swimsuit --check` verifies the exact approved design and fit plates.
Use the [Waterline Recline workflow](../farm-swimsuit-authoring.md#swimsuit-waterline-recline-splash) for the matching
Swimsuit splash. `pnpm farm:swimsuit --splash-queue` verifies the locked composition and lists ranked placements.

Use the [Farm Work workflow](../farm-work-authoring.md) for the single BASE05 `VAR02` design across all boards.
`pnpm farm:work --check` verifies the exact approved VAR02 plate used for the workwear cut and full-body fit.
Use the [Farm Work Cooldown workflow](../farm-work-authoring.md#farm-work-cooldown-splash) to prepare each wearer's
temporary standing fitting and matched Tender portrait. `pnpm farm:work --splash-queue` verifies the locked pose
and fitting references and lists ranked placements.

Use the [Farm Wedding workflow](../farm-wedding-authoring.md) for the five shared ceremony gowns and the ranked slot
queue. `pnpm farm:wedding --check` verifies the approved gown plates and shared fit.
Use the [Cathedral Wedding splash workflow](../farm-wedding-authoring.md#cathedral-wedding-splash) for the locked
sanctuary-platform composition and the wearer’s approved Tearful Joy expression.
`pnpm farm:wedding --splash-queue` verifies the composition and lists ranked placements.

Use the [shared seasonal authoring workflow](../farm-seasonal-authoring.md) for Spring, Summer, Fall, and Winter.
Across all five boards and official tiers, the within-tier spot 1–10 selects `VAR01`–`VAR10`. Run the season's
check and actor lookup to resolve the exact approved pin or mapped construction reference, the wearer's
palette, and the locked fit. Use **Four-season lineup** in the gallery to review the reference versions.
Use the season guides for [Spring](../farm-spring-authoring.md), [Summer](../farm-summer-authoring.md),
[Fall](../farm-fall-authoring.md), and [Winter](../farm-winter-authoring.md) tailoring and review checks.
