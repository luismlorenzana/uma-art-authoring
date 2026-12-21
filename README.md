# Uma Art Authoring

The [shared workflow](docs/workflows/authoring.md) maps the Uma Farm, Uma Cyberpunk, and Uma Quest
workspaces to the local gallery and Platform. Each game uses the same 200 official Ranker placements
across Tier 1–4, with DLC in a separate view. Run `pnpm roster:check` to verify the installed indexes and queues.

Use `roster/actors/<actor-id>/` for character studies, `enemies/` for enemy art, `work/` for active batch
work, and `archive/` for superseded pilots, audits and review rounds. The shared workflow describes the canonical paths.

## Original Cyberpunk characters

Original races and other original casts have their own collection tile inside the universe, with rank lists,
court groups and the four solo character album sections. They start with empty reference folders and use no
Ranker or franchise baselines. Read the [original character workflow](docs/original-character-authoring.md).
Prepare a private registry with `pnpm originals --universe uma-cyberpunk --collection <collection-key>`; add `--check`
to validate its hierarchy and starter files without writing or overwriting authoring work.

## Farm Ranker boards

[Open Farm Character Art](http://127.0.0.1:4323/character-art/uma-farm) to choose UMA, GEN, HSR, WUWA or ZZZ.
Tier 1–4 are the official Farm authoring tiers. DLC placements are opt-in for a batch. Compare the board's
Ranker revision and slot with the installed franchise index, then use `pnpm farm:spring --intake --actor <actor-id>`
to resolve the original references, assigned design and fit. The [shared Ranker intake](docs/workflows/authoring.md#verify-the-ranker-placement)
explains index and checklist precedence and how to preview a board refresh. The [Farm character workflow](docs/farm-character-authoring.md)
covers the full path from Base Art intake through exact-image approval and later outfit work.

The [Farm Garden Party workflow](docs/farm-garden-party-authoring.md) covers the 25 official outfit references,
shared fit, Tier 1–4 slot assignments and splash handoff. Use `pnpm farm:garden-party --queue --board <board> --tier <1-4>`
for an official batch.

The [Farm swimsuit workflow](docs/farm-swimsuit-authoring.md) uses one official design, VAR04, across all five boards.
Run `pnpm farm:swimsuit --queue` for the ranked assignments or `--actor <actor-id>` for exact authoring references.

The [Farm Kimono workflow](docs/farm-kimono-authoring.md) uses one official BASE07 design, VAR01, across all five boards.
Run `pnpm farm:kimono --check` to verify the design and fit or `--actor <actor-id>` for the wearer's inputs.

The [Farm Dinner workflow](docs/farm-dinner-authoring.md) uses five shared gowns across all five boards. Run
`pnpm farm:dinner --queue` for the slot assignments and `pnpm farm:dinner --check` to verify the reference library.

The [Farm Wedding workflow](docs/farm-wedding-authoring.md) assigns five approved ceremony gowns by slot across all
five boards. Run `pnpm farm:wedding --queue` for assignments and `pnpm farm:wedding --check` to verify the references.

The [Farm Summer workflow](docs/farm-summer-authoring.md) assigns one of five approved outfits on each board.
Run `pnpm farm:summer --queue` for assignments and `pnpm farm:summer --check` to verify all 25 references and the shared fit.

The [Farm Spring workflow](docs/farm-spring-authoring.md) assigns one of five approved jacket-and-crop looks per
board. Run `pnpm farm:spring --queue` for assignments and `pnpm farm:spring --check` to verify the designs and fit.

## Farm Character Sprites

Farm character albums have a Character Sprites tab. Prepare the official Ranker roster with
`pnpm farm:categories --category character-sprites`, then validate with the same command plus `--check`.
Read the [Character Sprites authoring and publishing guide](docs/farm-character-sprites.md) before starting.

## Duo Splash Art

Run `pnpm duos --all` to prepare Farm's 75 shared pairs and Cyberpunk's reciprocal crew and Human pairs from their existing
private metadata. `pnpm duos --all --check` validates the preparation. The Farm Duos menu and character album tabs
reference the existing authored profiles and save each pair's splash once. Cyberpunk's Duo Splash Art tab belongs
to the crew character. Read the [authoring and publishing workflow](docs/duo-splash-authoring.md) before starting.
Farm art sessions use the [installed Farm pairing register](docs/duo-splash-authoring.md#farm-pairing-register).

Run `pnpm install` and `pnpm gallery` for the [Local Art Gallery](http://127.0.0.1:4323).
Choose Uma Quest, Uma Farm, or Uma Cyberpunk, then choose an art type and open an album.
For Quest intake, base references, wardrobe and album approvals, open the [Quest art authoring workflow](docs/workflows/uma-quest.md).
Farm, Cyberpunk and Quest Character Art boards show Tier 1–4. The direct album URLs remain available for DLC placements.
Roster cards use square crops from the approved local Spring or Outdoors base when available, with the original profile as a fallback.
Albums offer Base Art, Facial Expressions, Splash Art and Sprites, with additional sections by universe.
Cyberpunk also has [Humans](http://127.0.0.1:4323/gallery/cyberpunk/bosses) and Lieutenant albums.
Each boss has a single album with shared pilot, combat and off-duty art.
See the [boss workspace guide](docs/cyberpunk-bosses.md) for the folder layout and approval workflow.

Every Cyberpunk character album also has a Combat Sprites tab.
Draw assigned gear as part of the equipped sprite cels and any scene illustrations that call for it.
Read the [complete-sprite authoring, bundling and album rules](docs/cyberpunk-combat-sprites.md) before sprite work.
Run `pnpm cyberpunk:categories` to prepare the crew, Boss and Lieutenant sprite folders. Save crew studies
under `content/uma-cyberpunk/roster/actors/<actor-id>/categories/combat-sprites/`.
Use `pnpm run publish uma-cyberpunk --category combat-sprites --only <character-key> --dry-run` to preview publication
of an approved crew still-image selection. Playable bundles have their own approval and registration workflow.

The Cyberpunk Combat Sprites tab presents versioned approved bundles rather than an image grid. Point an
`active-bundle.json` containing `{"schemaVersion":1,"version":"v001"}` at a version's
`bundle.json` and texture pages. The player checks the bundle, lets you select the loadout,
direction and action, and shows frame timings and anchors. Check a version from this checkout
with `node --import tsx src/check-combat-sprites.ts <version-folder>`. The local album selection
is independent of the still-image publishing command and its approval records. Complete-character
v2 bundles draw one whole cel with four quarter views, preserving their authored timings and
contact cues. Albums require an exact `approval.json` with scope `complete-sprite-art-and-album`
pinning the bundle, placements and every atlas page. Register exact approved exports with
`node --import tsx tools/approve-complete-sprite-album.ts <private-approval-recipe.json>`; use `--dry-run` first.
Approved static bundles use the four-quarter pose viewer. Source paintings, individual preview images and contact
sheets are collapsed file references, not the primary album. Drafts stay in their standalone review player.

Boss and Lieutenant sprite studies use `content/uma-cyberpunk/roster/actors/<actor-id>/categories/combat-sprites/vNNN/`.
Boss off-duty studies can use a
separate `off-duty/vNNN/` under the same unit folder.
Legacy `fullBodyAssets` remain source references. Curated still-image selections use
`categories/combat-sprites/approved/manifest.json` under the same role, matched by `unitId`.
The folder command prepares each role from its existing cast records.

Farm character albums use regular Base Art, Expressions, and Splash Art. The Spring base and its matching
splash serve household nights. The Wedding base and matching splash serve the wedding night. The four retired
standard collections are archived in `content/uma-farm/archive/work/retired-night-art/`.
See the [Farm publishing workflow](docs/farm-life-publishing.md).

`pnpm rosters` is a compatibility entry point for the Ranker importer. See the
[Ranker intake notes](docs/workflows/authoring.md#verify-the-ranker-placement) before previewing an import.

`pnpm albums --check` compares generated pages with the saved albums. `pnpm albums` rebuilds the albums in place.
Set `approvedOnly: true` in an enemy app's local `cast/album.json` to show its current
approved art without draft iterations or inline Ranker reference images.

Use `content/<game>/roster/` for character albums, `content/<game>/enemies/` for a separate Ranker enemy board, and
`content/<game>/work/` for shared studies and staging. Set `UMA_ART_CONTENT` to use an alternate ignored content root.
`UNIVERSES_DIR` selects a legacy album root for older fixtures and checkouts.
The Ranker export defaults to the sibling `uma-platform` checkout. Set `UMA_PLATFORM_ROOT` or `UMA_CONTENT_DIR`
for a different checkout or content root. The importer also accepts an explicit `--ranker <directory>` or `--plan <file>`.

## Cyberpunk boss pilot-suit workflow

The private boss workspace is `content/uma-cyberpunk/roster/guest-cast/`. Read its
`handoff.md` and `off-duty/handoff.md` for the current queue and owner decisions, then
`combat-station-standard/README.md`, `master.json`, and `prompt-template.txt` for generation and review.
The sibling repo's authoring packets provide background and templates. Everyday-clothes work resumes
when the owner explicitly reopens it.

1. Match each boss's `character.json` ID to `unitId` in `guest-cast/approved/manifest.json`. For an authorized
   round, create a fresh `v00N/` under `actors/<actor-id>/`.
2. Use built-in image generation with the SHA-256-pinned roomier wedge master first and the boss's local
   identity references next. Preserve likeness, personal palette and the shared suit cut. Use the
   `character.json` cast faction color for the chest badge. A prior suit may supply likeness and palette.
3. Check the native 1024 × 1536 transparent RGBA PNG against the master. Look for pupils near y=257,
   soles near y=1486, clear space above hair and ornaments, and a visible full silhouette. Save the
   unmodified output, exact prompt, ordered input hashes and output hash. Give each version its own
   side-by-side review. A browser-aligned preview is comparison evidence.
4. Record the owner's exact wording, date and version scope. A batch approval covers the versions
   selected in the review index it names. Promote those PNGs byte for byte into `guest-cast/approved/`.
   Record one shared pilot row per boss with `kind: "base"`. Use a fresh approved
   filename for a replacement, retain the earlier PNG and move its record to `previousAssets`.
   Keep an existing album grouping key when replacing a base so its armor stays grouped with it.
5. Run `pnpm albums uma-cyberpunk` after an authorized album update, then
   `pnpm albums uma-cyberpunk --check`. Verify the shared records in the
   [Humans](http://127.0.0.1:4323/gallery/cyberpunk/bosses) album. Update the private handoff with
   the exact verdicts, pending variants and next step. Claude handles publishing and publication flags
   on the owner's instruction.

## Cyberpunk lieutenant outfit workflow

Follow the [lieutenant outfit workflow](docs/cyberpunk-lieutenant-outfits.md) and the private
`content/uma-cyberpunk/roster/guest-cast/lieutenants/outfit-standard-v001/` packet. The owner-locked set keeps each
subject's approved pilot identity and adds body armor, the continuous outdoor one-piece with an open fitted jacket and high-heel boots,
and regular barefoot quarters. The private standard pins the approved construction masters,
input order, frame, prompts and approval evidence. New subjects require their own exact-image
verdicts before promotion into the lieutenant album.

The same [Lieutenant guide](docs/cyberpunk-lieutenant-outfits.md#facial-expressions)
defines the expression tags for each approved look and the review step before album promotion.

For the S05 Front Seat splash, use the [Lieutenant ship-combat workflow](docs/cyberpunk-character-splash-art.md#lieutenant-ship-combat).
It covers the approved pilot suit and Determined expression, the seated composition master, and the Lieutenant album delivery.

For S06, use the [Lieutenant special-attack workflow](docs/cyberpunk-character-splash-art.md#lieutenant-special-attacks)
to resolve the Lieutenant's Ranker class by `unitId`. Tanks use the Tower Shield, Debuffers use the spiral sniper
laser, and Medics use the aimed medic gun and recovery field. Use the class master, the subject's approved Defiant
armor, and her corresponding equipped sprite set.

## Cyberpunk boss armor workflow

Follow the [boss armor workflow](docs/cyberpunk-boss-armor.md) to derive space body armor and full dragon
combat armor from a boss's current approved pilot suit. The private
`content/uma-cyberpunk/roster/guest-cast/armor-workflow-v001/` packet pins the approved geometry masters and provides
stage prompts, a subject profile and a study manifest template. Resolve each subject by `unitId`,
carry her current pilot identity and colors through the sequence, and review exact new versions
before promotion.

## Cyberpunk boss outfit workflow

Start with the private handoff and the active body standard pinned by `casual/wardrobe-standard.json` in the boss
workspace. Its approved front reference sets shared adult proportions and neutral stance for subsequent boss art.
Use the subject's own approved pilot suit and Ranker references
for likeness, palette, and scale. Apply the new outfit brief for clothing and hardware.

Verify the pinned PNG hashes before use. Record every exact input and its role, maintain the matched full-body
framing between views, and present one outfit at a time for an owner verdict. Save and promote the exact
approved PNGs to the corresponding local album. Record approved body references in the private standard.

For outdoor outfits, start with the locked garment cuts in the active `outfits` list of the private catalog
at `casual/approved/outdoor-baselines/manifest.json`. Re-author each cut for the subject using her approved
pilot suit and Ranker references for likeness and palette. Use the matching body-build view for proportions
and the locked outfit reference for garment construction. Save the reference's ID, source version and SHA-256
with the other inputs. Review each new character render for its own album approval.

For a wardrobe pass, use the four front views in the private `casual/wardrobe-standard.json`: reform,
quarters, and the two locked outdoor cuts. Rear views are retired from this authoring workflow.
Keep a version-and-hash selection manifest for review. A batch authoring request
does not approve the resulting studies; promote only the exact versions the owner approves.
Follow the current handoff for batch or sequential review. In sequential review, finish the current boss's
corrections, wait for the owner's verdict, and remove approved characters from the pending outfit page.
Retired looks leave active manifests and review queues while their files and approval history stay intact.
A cast record can list `retiredWork` image paths relative to its folder to omit those studies from the cast album.

Run `pnpm cast uma-cyberpunk --dry-run` to preview a cast-folder sync.
Each enemy app can keep local display names in its ignored `cast/name-overrides.json`,
mapping unit IDs to names. Cast sync preserves these names while using the source cast
for folder paths, IDs and references.
The standard publisher withdraws the historical Farm Kimono and Dinner looks and the historical Cyberpunk Street, Quarters, Ship Casual, and Expedition looks, including their outfit-bound portraits and splashes. Existing local study records remain available for history. The game-specific release processes handle current media bindings and storage retirement.

The standard portrait, sprite, and splash publishers honor the signed derived-art retirement inventory for each game. A retired image's exact digest is withheld. Newer approved versions can publish under the same identity.

On the owner's publishing instruction, run `pnpm run publish <universe> [--guest-cast | --portraits] [--only <ids>]`.
`--dry-run` plans a publish using existing bucket metadata. The publisher uses the existing scoped Google Cloud CLI configuration and bucket.
`pnpm status` refreshes the publication records without uploading art.

## Cyberpunk boss recovery splash workflow

Use the private [recovery splash standard](content/uma-cyberpunk/roster/guest-cast/off-duty/recovery-splash-standard-v001/README.md)
for its four approved scene masters, full authoring history, exact prompts, reference hashes and reusable templates.
The set is a seated recovery chair in Neutral, Relieved and Remorseful, plus a standing recovery station in Neutral.
Each new subject uses her own approved reform outfit, likeness, adult proportions and expression references.
Scene masters supply equipment, pose, composition and rendering. Fit the holders to natural limb proportions.

Keep versioned studies under `content/uma-cyberpunk/work/splash-art/bosses/<character-key>/`.
Promote exact owner-approved files into `content/uma-cyberpunk/roster/guest-cast/splash-art/manifest.json`, matched by `unitId`.
Use a separate scene key for each expression so all three seated images remain visible in the Splash Art tab.
Record each image hash, prompt, ordered inputs and exact approval. The private standard includes the promotion
receipt, four-image review and new-character profile template. Other characters require their own image verdicts.

## Cyberpunk character splash workflow

Follow [the character splash workflow](docs/cyberpunk-character-splash-art.md) after the required wardrobe and expressions
are approved. Prepare a full-body outfit base carrying the requested expression, inspect it, then author a fresh
complete scene from that base and the exact same-ID approved scene master with built-in image generation. The master
sets pose, camera, crop, setting and ambient lighting. For Boss Enemy special attacks, derive the weapon aura hue
from the subject's approved color identity. Generic empty environments are optional supporting references. Record both stages.

Scene order: Meeting → Battle Station → Quarters seated → Quarters kneeling → Quarters bed.
Use S01–S07 for Meeting, Station, seated Neutral/Tender/Loving, kneeling Loving and overhead bed Loving.
Flustered is retired from splash authoring. Preserve a mapping for explicit owner-directed renumbering, stable technical
IDs and separate sort positions, with distinct scene keys for expression variants.
The private `content/uma-cyberpunk/roster/splash-workflow-v004/` contains accepted examples,
exact prompts, hashes, seven pose/setting recipes and a composition review checklist. Compare each full candidate with
its master before expanding variants or marking it ready. Promote only exact owner-approved images and verify the album.
The [seated S02 recipe](docs/cyberpunk-character-splash-art.md#seated-battle-station) covers the head-on controls,
two supported boots and the low tail route beside the chair.

The same private workflow README indexes additional approved scene catalogs for Spa Recovery, Quarters,
Motorcycle, [crew special attacks](docs/cyberpunk-character-splash-art.md#crew-special-attacks)
and [Boss Enemy splashes](docs/cyberpunk-character-splash-art.md#boss-enemy-scenes),
with full setting and pose recipes, fresh-scene prompt templates and original provenance.
Their short IDs are character-local. Resolve references by catalog, scene key, technical ID and hash.
Reuse or literally export an existing approved expression-on-outfit state before scene generation; if absent,
complete expression authoring first. Historical expression-edit prompts are provenance for the accepted masters.

## Cyberpunk facial-expression workflow

Use the [Cyberpunk expression workflow](docs/cyberpunk-expressions.md) for the six numbered Base Art looks.
`pnpm cyberpunk:expressions plan --board <board> --actor <ranker-id>` resolves the approved source for each look.
`pnpm cyberpunk:expressions check` verifies the study's literal crops, masked layers, and compositions.
For earlier campaign-specific sets, see [boss armor portraits](docs/cyberpunk-boss-armor.md#boss-armor-portraits)
and the [lieutenant squad workflow](docs/cyberpunk-lieutenant-outfits.md#facial-expressions).

## Facial Expressions

Use the [Face-relative Balanced emote workflow](docs/workflows/face-emotes.md) for Farm, Cyberpunk, and Quest. The shared guide identifies the current inputs, album selection and owner approval record.

## Farm Life publishing

Use the [selected-character publishing runbook](docs/farm-life-publishing.md) to publish approved outfits,
splash art, and dialogue portraits, then verify and promote the scoped Farm master-data release. The runbook
includes the Windows launcher workaround.

Commit source code, generic workflow guidance and synthetic fixtures only. Keep cast names, original art, drafts, exact prompts and approvals, manifests, references and generated files under the ignored `content/`. CI validates the Git index.

## Cyberpunk four-pillar packets

Start with the [canonical Cyberpunk packet queue](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/README.md#four-pillar-art-and-story-queue) and [shared delivery contract](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/design/campaign-art-delivery.md). The art work begins with Pillar 1's four splash scenes.

The local full handoff is at `content/uma-cyberpunk/work/handoff/cyberpunk-four-pillars/README.md`. Its source revision and hashes identify the canonical snapshot. `content/uma-cyberpunk/work/handoff/cyberpunk-four-pillars-handoff.json` identifies the game checkout and one shared private progress register. These local files stay ignored with other authoring material; cast, scripts, pictures and verdicts remain private. Refresh the handoff from the canonical queue when its contracts change.

## Cyberpunk game publishing

An approved Cyberpunk publish updates Platform first, then runs the game’s scoped art-only publisher. Looks, portrait recipes, enemies and the Combat Sprites category pass their exact `--only` selection to the game. `--no-release` stops at Platform. `--dry-run` assesses currently published game sources without uploading. Farm retains its existing master-data release path.

Set `UMA_CYBERPUNK_ROOT` to the game checkout, or use the existing ignored handoff’s `canonicalGameCheckout`. The game registry is `content/campaign-art-plan/art-publish.json` (`CYBER_ART_CONFIG` overrides it). See the [game publishing runbook](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/technical/campaign-art-publishing.md) for candidates, private receipts, missing bindings and recovery. A game-stage failure exits nonzero after Platform may already have received the art; repair through the game’s `pnpm art:publish` command. Publishing a category does not implement an unfinished game renderer.
