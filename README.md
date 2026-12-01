# Uma Art Authoring

## Quest: Umas, Humans and Elves

Quest's [character-authoring workflow](docs/quest-character-authoring.md) uses the existing Uma roster and carries
over its current Human/Elf groups from the source cast. `pnpm quest:cast` prepares the metadata, three album tabs
and reciprocal relationship links. Approved pilot/base images are referenced in place; no image is copied or
approved as Quest art. Use `--dry-run` to preview preparation and `--check` to validate it without writing.

`pnpm quest:albums` prepares Facial Expressions, Splash Art and Character Sprites inside all three species' albums.
It pins approved Quest outfit references, leaves unauthored actors pending, and preserves authored files and approvals.
Read the [Quest album workflow](docs/quest-art-albums.md); add `--check` to validate without writing.

## Owner-private base and splash alternatives

The [private-variant workflow](docs/private-art-variants.md) preserves existing image IDs. Agents must follow the
no-access rules in `AGENTS.md` and `CLAUDE.md`; private images and related creative material must never be viewed
or entered into agent context. `pnpm private-art` prepares normal references or publishes approved files opaquely
to a separate feed. No unlock key is required. The normal gallery never previews private variants.

## Original Cyberpunk characters

Original races and other original casts have their own collection tile inside the universe, with rank lists,
court groups and the standard five character album sections. They start with empty reference folders and use no
Ranker or franchise baselines. Read the [original character workflow](docs/original-character-authoring.md).
Prepare a private registry with `pnpm originals --universe cyberpunk --collection <collection-key>`; add `--check`
to validate its hierarchy and starter files without writing or overwriting authoring work.

## Farm Character Sprites

Farm character albums have a Character Sprites tab. Prepare all 50 private starter studies with
`pnpm farm:categories --category character-sprites`, then validate with the same command plus `--check`.
Read the [Character Sprites authoring and publishing guide](docs/farm-character-sprites.md) before starting.

## Farm Human Umas

Open [Human Umas](http://127.0.0.1:4323/gallery/farm-life/human-umas) in the local Farm gallery.
The Human rank order comes from Cyberpunk's ranked Boss album. Each entry links its approved pilot suit and original
reference. Put experimental Farm artwork in the actor's own versioned study under the ignored Farm cast.
Select the approved baseline study with `active-study.json` and mark its asset `baseline: true` in `fullBodyAssets`.
Character Art hides the source cards when the approved baseline appears. Keep the source links in `character.json`.
Run `pnpm farm:humans` to prepare or refresh the album and `pnpm farm:humans --check` to verify it.

## Farm role albums

[Open Farm Character Art](http://127.0.0.1:4323/character-art/uma-farm) to choose Uma, Human, Elf,
Devil, or Angel. Start with the [Farm character authoring workflow](docs/farm-character-authoring.md).
Uma base work follows the existing Farm workflow. The four outside roles establish an approved Farm Spring
translation first, then use the shared Farm wardrobe, Expressions, Splash Art and Sprites workflows.
Run `pnpm farm:sections` to refresh source links and prepare missing versioned studies. Use
`pnpm farm:sections --check` to verify the bootstrap. Existing Farm studies retain their selected versions.

## Duo Splash Art

Run `pnpm duos --all` to prepare Farm's 75 shared pairs and Cyberpunk's 50 crew/Boss Ally pairs from their existing
private metadata. `pnpm duos --all --check` validates the preparation. The Farm Duos menu and character album tabs
reference the existing authored profiles and save each pair's splash once. Cyberpunk's Duo Splash Art tab belongs
to the crew character. Read the [authoring and publishing workflow](docs/duo-splash-authoring.md) before starting.
Farm art sessions must follow the committed [Farm pairing register](docs/duo-splash-authoring.md#farm-pairing-register).

Run `pnpm install` and `pnpm gallery` for the [Local Art Gallery](http://127.0.0.1:4323).
Choose Uma Quest, Uma Farm, or Uma Cyberpunk, then choose an art type and open an album.
For Quest intake, neutral bases, wardrobe tiers and album approvals, open the [Quest character authoring guide](docs/quest-character-authoring.md).
Characters follow the first five Ranker tiers. The first authored look takes the card image
when available. Albums use Character Art, Facial Expressions, and Splash Art in every universe.
Cyberpunk also has [Bosses](http://127.0.0.1:4323/gallery/cyberpunk/bosses) and Lieutenant albums.
Each boss has a single album with shared pilot, combat and off-duty art.
See the [boss workspace guide](docs/cyberpunk-bosses.md) for the folder layout and approval workflow.

Every Cyberpunk character album also has a Combat Sprites tab.
Draw assigned gear as part of the equipped sprite cels and any scene illustrations that call for it.
Read the [complete-sprite authoring, bundling and album rules](docs/cyberpunk-combat-sprites.md) before sprite work.
Run `pnpm cyberpunk:categories` to prepare the crew, Boss and Lieutenant sprite folders. Save crew studies
under `content/authoring/character-universes/cyberpunk/categories/combat-sprites/characters/<key>/`.
Use `pnpm run publish cyberpunk --category combat-sprites --only <character-key> --dry-run` to preview publication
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

Enemy sprite studies use `cyberpunk/<role>/categories/combat-sprites/characters/<unit-id>/vNNN/`,
where `<role>` is `enemies` or `enemies/lieutenants`. Boss off-duty studies can use a
separate `off-duty/vNNN/` under the same unit folder.
Legacy `fullBodyAssets` remain source references. Curated still-image selections use
`categories/combat-sprites/approved/manifest.json` under the same role, matched by `unitId`.
The folder command prepares each role from its existing cast records.

Every Farm character album has four additional tabs, Pajama Outfits, Wedding Anniversary Outfits,
Pajama Splash, and Wedding Anniversary Splash. Run `pnpm farm:categories` once to prepare
their 50 character folders. `--dry-run` previews missing files.

The [current Farm wardrobe](docs/farm-life-expressions.md#current-numbered-wardrobe) uses **PJM01, PJM02, PJM05,
PJM09 and PJM10**, with one bed-recline splash per slot. Existing study files can keep earlier briefs and approvals.
Use the current slots for new work and rebuild local albums after updating the checkout.

Work in `content/authoring/character-universes/farm-life/categories/<category>/characters/<key>/vNNN/`.
An approved `active-study.json` beside the versions selects a manifest with `fullBodyAssets`
for outfits or `assets` for splash art. Each asset needs its character, id, outfit, image,
dimensions, SHA-256, and dated owner approval. Category-wide approved selections can instead
live in `categories/<category>/approved/manifest.json`. Give each selection a unique id
within that character's category. The ranked roster and baseline references are reused.

For a numbered wardrobe that follows an approved collection, use the
[night wardrobe comparison workflow](docs/farm-life-night-wardrobe.md). Check each
look against its matching garment reference before expanding it into splash art.

Publish a category with `pnpm run publish farm-life --category pajama-outfits --only <character-key> --dry-run`.
Use `pajama-outfits`, `wedding-anniversary-outfits`, `pajama-splash`, or
`wedding-anniversary-splash`. Remove `--dry-run` on the owner's publishing instruction.
The index carries the category to Character Art, where it has its own heading on the
character's page. These extra collections have their own approval and publication records.
Category publishing updates Character Art. The Farm master release uses the selected standard and numbered night splashes.

`pnpm rosters --dry-run` checks the three rosters and their full-body baselines against the existing
ranked baseline library. `pnpm rosters` fills missing character folders, references, and briefs,
then updates the ordered lists. It preserves existing authoring files.

`pnpm albums --check` compares generated pages with the saved albums. `pnpm albums` rebuilds the albums in place.
Set `approvedOnly: true` in an enemy app's local `cast/album.json` to show its current
approved art without draft iterations or inline Ranker reference images.

Private work lives in `content/authoring/`, including `character-universes/` and `splash-art/`.
Set `UMA_ART_CONTENT` for an alternate private directory or `UNIVERSES_DIR` for a universe collection directory.
The Ranker stays in the sibling `uma-platform` checkout. Set `UMA_PLATFORM_ROOT` or `RANKER_DIR` to use it elsewhere.

## Cyberpunk boss pilot-suit workflow

The private boss workspace is `content/authoring/character-universes/cyberpunk/enemies/`. Read its
`handoff.md` and `off-duty/handoff.md` for the current queue and owner decisions, then
`combat-station-standard/README.md`, `master.json`, and `prompt-template.txt` for generation and review.
The sibling repo's authoring packets provide background and templates. Everyday-clothes work resumes
when the owner explicitly reopens it.

1. Match each boss's `character.json` ID to `unitId` in `enemies/approved/manifest.json`. For an authorized
   round, create a fresh `v00N/` under `enemies/cast/tier-<n>/<NN>-<uma>/<boss>/`.
2. Use built-in image generation with the SHA-256-pinned roomier wedge master first and the boss's local
   identity references next. Preserve likeness, personal palette and the shared suit cut. Use the
   `character.json` cast faction color for the chest badge. A prior suit may supply likeness and palette.
3. Check the native 1024 × 1536 transparent RGBA PNG against the master. Look for pupils near y=257,
   soles near y=1486, clear space above hair and ornaments, and a visible full silhouette. Save the
   unmodified output, exact prompt, ordered input hashes and output hash. Give each version its own
   side-by-side review. A browser-aligned preview is comparison evidence.
4. Record the owner's exact wording, date and version scope. A batch approval covers the versions
   selected in the review index it names. Promote those PNGs byte for byte into `enemies/approved/`.
   Record one shared pilot row per boss with `kind: "base"`. Use a fresh approved
   filename for a replacement, retain the earlier PNG and move its record to `previousAssets`.
   Keep an existing album grouping key when replacing a base so its armor stays grouped with it.
5. Run `pnpm albums cyberpunk` after an authorized album update, then
   `pnpm albums cyberpunk --check`. Verify the shared records in the
   [Bosses](http://127.0.0.1:4323/gallery/cyberpunk/bosses) album. Update the private handoff with
   the exact verdicts, pending variants and next step. Claude handles publishing and publication flags
   on the owner's instruction.

## Cyberpunk lieutenant outfit workflow

Follow the [lieutenant outfit workflow](docs/cyberpunk-lieutenant-outfits.md) and the private
`cyberpunk/enemies/lieutenants/outfit-standard-v001/` packet. The owner-locked set keeps each
subject's approved pilot identity and adds unhelmeted armor, the compact elf-fit helmeted
armor, the continuous outdoor one-piece with an open fitted jacket and high-heel boots,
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

Follow the [boss armor workflow](docs/cyberpunk-boss-armor.md) to derive space body armor, full dragon
combat armor and sealed helmeted armor from a boss's current approved pilot suit. The private
`cyberpunk/enemies/armor-workflow-v001/` packet pins the approved geometry masters and provides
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

Run `pnpm cast cyberpunk --dry-run` to preview a cast-folder sync.
Each enemy app can keep local display names in its ignored `cast/name-overrides.json`,
mapping unit IDs to names. Cast sync preserves these names while using the source cast
for folder paths, IDs and references.
On the owner's publishing instruction, run `pnpm run publish <universe> [--enemies | --portraits] [--only <ids>]`.
`--dry-run` plans a publish using existing bucket metadata. The publisher uses the existing scoped Google Cloud CLI configuration and bucket.
`pnpm status` refreshes the publication records without uploading art.

## Cyberpunk boss recovery splash workflow

Use the private [recovery splash standard](content/authoring/character-universes/cyberpunk/enemies/off-duty/recovery-splash-standard-v001/README.md)
for its four approved scene masters, full authoring history, exact prompts, reference hashes and reusable templates.
The set is a seated recovery chair in Neutral, Relieved and Remorseful, plus a standing recovery station in Neutral.
Each new subject uses her own approved reform outfit, likeness, adult proportions and expression references.
Scene masters supply equipment, pose, composition and rendering. Fit the holders to natural limb proportions.

Keep versioned studies under `content/authoring/splash-art/cyberpunk/bosses/<character-key>/`.
Promote exact owner-approved files into `cyberpunk/enemies/splash-art/manifest.json`, matched by `unitId`.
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
The private `content/authoring/character-universes/cyberpunk/splash-workflow-v004/` contains accepted examples,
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

Use the private `content/authoring/character-universes/cyberpunk/expression-workflow-v001/README.md`
with the active outfit/expression standard in `content/cyberpunk-four-pillars/`.
Author one transparent face layer per identity and expression for outfits that share the same face geometry,
and one literal neutral crop per outfit. Measure one face placement per outfit. When the approved face
scale, angle, or fringe prevents an integer fit, author outfit-specific layers at that outfit’s native scale.
For the Boss Enemy sequence, see [boss armor portraits](docs/cyberpunk-boss-armor.md#boss-armor-portraits).
For a full Lieutenant squad re-authoring, see the [Lieutenant expression workflow](docs/cyberpunk-lieutenant-outfits.md#facial-expressions), including the face-only owner review and complete replacement approval.
Review all unique expressions once on a reference base plus a small
contrasting-outfit stress set; verify every required state in memory. Keep pieces and recipes, with compact
review sheets rather than a library of flattened permutations. Coordinates and feature guards are measured
per character; an accepted pilot supplies the process and expression strength.

Record exact owner approval against the reviewed hashes before promoting into the shared private
`cyberpunk/dialogue-portraits/` collection. The existing Facial Expressions tab reads those pieces and recipes.
The private workflow includes a reusable saved-piece verifier, a measured-study template and a local promoter.
Preserve existing approvals and use new version paths for revisions. Publishing follows its own owner instruction.

## Farm Life facial expressions

Use the [Farm expression workflow](docs/farm-life-expressions.md) and the game's scene-based approval matrix.
Run `pnpm farm:expressions plan` before a new expression pass, or use `--all-looks` to include numbered pajamas
and formal anniversary looks. The first numbered looks also cover the earlier story scenes. The other numbered
looks start with Neutral, Tender and Loving, with additional reviews for specific story beats. Existing approved
sets carry forward. The private Farm `README.md` and `handoff.md` identify current work.

`pnpm farm:expressions check --manifest <selected-manifest> --approved` checks planned review coverage and declared
approvals. Continue running the saved-piece pixel/mask verifier and recording the owner's exact-image verdict.

## Farm Life publishing

Use the [selected-character publishing runbook](docs/farm-life-publishing.md) to publish approved outfits,
splash art, and dialogue portraits, then verify and promote the scoped Farm master-data release. The runbook
includes the Windows launcher workaround.

Commit source code, generic workflow guidance and synthetic fixtures only. Keep cast names, original art, drafts, exact prompts and approvals, manifests, references and generated files under the ignored `content/`. CI validates the Git index.

## Cyberpunk four-pillar packets

Start with the [canonical Cyberpunk packet queue](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/README.md#four-pillar-art-and-story-queue) and [shared delivery contract](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/design/campaign-art-delivery.md). The art work begins with Pillar 1's four splash scenes.

The local full handoff is at `content/cyberpunk-four-pillars/README.md`. Its source revision and hashes identify the canonical snapshot. `content/cyberpunk-four-pillars-handoff.json` identifies the game checkout and one shared private progress register. These local files stay ignored with other authoring material; cast, scripts, pictures and verdicts remain private. Refresh the handoff from the canonical queue when its contracts change.

## Cyberpunk game publishing

An approved Cyberpunk publish updates Platform first, then runs the game’s scoped art-only publisher. Looks, portrait recipes, enemies and the Combat Sprites category pass their exact `--only` selection to the game. `--no-release` stops at Platform. `--dry-run` assesses currently published game sources without uploading. Farm retains its existing master-data release path.

Set `UMA_CYBERPUNK_ROOT` to the game checkout, or use the existing ignored handoff’s `canonicalGameCheckout`. The game registry is `content/campaign-art-plan/art-publish.json` (`CYBER_ART_CONFIG` overrides it). See the [game publishing runbook](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/technical/campaign-art-publishing.md) for candidates, private receipts, missing bindings and recovery. A game-stage failure exits nonzero after Platform may already have received the art; repair through the game’s `pnpm art:publish` command. Publishing a category does not implement an unfinished game renderer.
