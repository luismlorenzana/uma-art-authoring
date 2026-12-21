# Shared art authoring workflow

| Universe | Guide | Existing Ranker universe ID |
| --- | --- | --- |
| Uma Farm | [Farm](uma-farm.md) | farm-life |
| Uma Cyberpunk | [Cyberpunk](uma-cyberpunk.md) | cyberpunk |
| Uma Quest | [Quest](uma-quest.md) | high-fantasy |

| Checkout | Responsibility |
| --- | --- |
| `uma-art-authoring` | Local Art Gallery, album and asset workflows, review and verification tools, and approved art publication. Run art intake and gallery commands here. |
| `uma-platform` | Ranker, its mirrored `content/authoring/ranker/plan.json`, hosted Character Art and Enemy Art, and the master-data release pipeline. |
| Game and story checkouts | Outfit and scene requirements, runtime bindings, and game-specific release steps. Follow the applicable universe or publishing guide for the consumer in scope. |

On the shared Windows setup, work in `%USERPROFILE%\workspace\uma-art-authoring`. Its ignored `content/` resolves
to `U:\workspace\uma-art-authoring\content`. Start the [Local Art Gallery](http://127.0.0.1:4323) with `pnpm gallery`.
The Platform mirror defaults to the sibling `uma-platform` checkout. `UMA_PLATFORM_ROOT` and `UMA_CONTENT_DIR`
override the checkout and its content root. `UMA_ART_CONTENT` overrides the Art Authoring content root.
The three universe directories are `uma-farm`, `uma-cyberpunk`, and `uma-quest`. Each contains `roster/` for character
albums, `enemies/` for actual ranked enemies where applicable, and `work/` for shared studies, batch plans, reviews,
and release handoffs. Keep character-specific versions with their actor album. Keep batch-only files in `work/`.
Use `work/outfit-reviews/` for current shared outfit reviews. Retired pilots, audits, review versions, and old
handoffs live in `archive/work/` or `archive/roster/`, under their former grouping. Use the active reference
registers in `work/` and current approval manifests in `roster/` for new authoring.
Farm, Cyberpunk and Quest use UMA, GEN, HSR, WUWA and ZZZ for Character Art. An actor's franchise board comes
from the placement. The actor's source franchise, source role, album key, and stable Ranker identity are separate
fields. Farm has no separate published Enemy Art board. Cyberpunk and Quest have their own Enemy Art scopes.
Standard album categories are Base Art, Facial Expressions, Splash Art, and Sprites, with Duos
and universe-specific collections where supported.

Use `roster/actors/<actor-id>/` for every Farm, Cyberpunk, and Quest character, including DLC and historical work.
The folder name is the stable Ranker identity. Placement changes update the index and checkout queue.
Use the world's separate `enemies/` folder for actual Enemy Art. Approved art for every character lives in the one `roster/approved/`
and `roster/splash-art/`. Never add a folder, album or field that files a character by a story role; `pnpm albums --check` refuses it.
Ranker's saved IDs, old review URLs, category names in existing manifests, and game release recipes retain their existing keys.
Use Ranker's band kind to distinguish official tiers from DLC. The stored key `T5` identifies DLC 1.

## Base Art outfit slots

Use the shared slot and name together in briefs, batch queues, and cross-game reviews, for example
`Date 03 · Workwear`. Base Art albums and comparisons display **Seasonal Outfits**, **Date Outfits**,
**Combat**, and **Other Base Art** in that order, with Outing last in Date Outfits. An album shows each
group once it contains art. Show the plain outfit name in album captions and give shared slot IDs their
own column in comparison tables.

| Shared slot | Standard name | Uma Farm | Uma Cyberpunk | Uma Quest |
| --- | --- | --- | --- | --- |
| Seasonal 01 | Spring | Spring | Spring | Spring |
| Seasonal 02 | Summer | Summer | Summer | Summer |
| Seasonal 03 | Fall | Fall | Fall | Fall |
| Seasonal 04 | Winter | Winter | Winter | Winter |
| Date 01 | Pajamas | Pajamas | Pajamas | Pajamas |
| Date 02 | Swimwear | Swimsuit | Swimsuit | Swimwear |
| Date 03 | Workwear | Farm Work | Mechanic Work | Mining Work |
| Date 04 | Outing | Garden Party | Biker | Night Ball |
| Combat 01 | Primary Combat | Magical Girl | Body Armor | Knight Armor |
| Combat 02 | Alternate Combat | Magical Girl Awakened | Armored Awakened | Knight Awakened |
| Other 01 | Wedding | Wedding | — | — |
| Other 02 | Pilot Suit | — | Pilot Suit | — |

Outing is the shared date wardrobe slot for each game's own occasion. Combat includes the primary look
and an alternate where the game has one. Other Base Art lists game-specific outfits where they exist.

Use local numbers and outfit keys when selecting and registering art. The
[Farm slot list](../farm-character-authoring.md#name-new-outfit-art),
[Cyberpunk slot list](uma-cyberpunk.md#character-authoring-sequence), and
[Quest outfit keys](uma-quest.md#date-outfits-and-combat) identify the corresponding records.

## Verify the Ranker placement

1. Read `rankerCanon.revision` and `rankerCanon.rankBands` in the finalized Platform export at
   `content/authoring/ranker/plan.json` in the Platform checkout. Use `rankerCanon.officialRoster` for official
   franchise authoring. It covers **Tier 1–4** (`T1`–`T4`), with ten spots per tier on each of the five boards
   and 200 placements in total. For owner-scoped DLC, use `rankerCanon.franchiseRankings`. Use the current band
   labels in new records. `T5` is DLC 1, `T6` is DLC 2, `T7` is DLC 3, and `T8` is DLC 4. DLC can have empty spots.
2. Open `content/<game>/roster/ranker/character-index.json`. Compare its `franchiseRevision` with the export.
   `officialBoards` contains 200 entries. `dlcBoards` contains DLC assignments. `roleAlbums` retains game cast
   roles and their history. Use `ranker/official-checklist.md` for official work and `ranker/dlc-checklist.md` for
   owner-scoped DLC. Confirm the actor's identity, slot, and `character.json` under `roster/actors/<actor-id>/`.
   The exported handoff snapshots live under `roster/ranker/handoff/`. Retired queues and unassigned studies
   live under `archive/roster/history/` when a universe has them.
3. Open `/character-art/<universe>/<board>` for the official gallery or select **DLC** on that board. Open the
   actor's Base Art to check the originals and current approval. Refresh the installed roster when Ranker
   has a newer revision. Farm seasonal authoring uses the [shared VAR01–VAR10 lineup](../farm-seasonal-authoring.md)
   after the placement is confirmed.
4. Record the board, tier, spot, stable ID and franchise revision in the study. Reuse the indexed album when an
   actor moves. Keep existing files, asset IDs, exact approvals and historical review labels. Use the current
   placement for a new assignment. Include DLC in a batch when the owner specifies it.

`pnpm ranker:albums --universe <universe> --dry-run` previews an index refresh for official and DLC
placements. The preview lists added spots by Ranker band and verifies the original references for new DLC albums.
`--check` verifies the installed result. Run `pnpm roster:check` to compare all three local indexes, checklists, and actor records against the same export. If the importer rejects an export, preserve the installed roster and
report any unresolved placement or missing album.

## Author, approve, and deliver

1. Resolve the applicable universe's identity and construction references. Pin their roles, native dimensions,
   paths and hashes. Save new versions and reviewers in ignored `content/`. Keep shared batch files in `work/`.
2. Present the exact candidate and record the owner's verdict for that version and hash. Preserve earlier studies
   and selections. On approval, follow the universe's manifest and active-selection rules, then reopen the local
   album and verify it serves the selected PNG. Local approval completes that art pass.
3. For an owner-authorized publication, dry-run the applicable publisher and check the destinations, stable IDs,
   approved hashes and game dependencies. Read back the Platform album after delivery. Verify the scoped game
   release or expression recipe when that integration is part of the request.

The publisher reuses exact published objects whenever their hash-named paths and checksums match.
For new batches it stages links to the ignored local mirror and removes the staging directory after the upload attempt.

Use the [Face-relative Balanced emote workflow](face-emotes.md) for facial expressions in Farm, Cyberpunk and Quest.
Review one set per actor and game against its approved Spring frame. Register the exact owner-approved versions and
digests in the actor’s `dialogue-portraits/emotes/index.json` and verify the local Facial Expressions album against
the review. For splash art, pin the selected outfit and the active emote for the requested expression.

## Farm Spring reference rosters

Cyberpunk and Quest use the approved Farm Spring plate for first-time intake by Ranker identity. After local
approval of Cyberpunk Base Art 01, start later Cyberpunk looks from that actor's
[numbered identity reference](uma-cyberpunk.md#base-art-identity).
For [Quest](uma-quest.md), pin the current approved Farm Spring and the franchise originals for the same actor.
Spring supplies identity and palette. Use the approved Cyberpunk Outdoors for a fitted-silhouette comparison when the brief calls for it.
Use the approved Garden Party shared fit for body proportions and the pinned Quest master for each assigned outfit.
Start with [Seasonal Outfits](../quest-seasonal-authoring.md), which uses one shared construction template
per season for every Quest actor. The wearer's approved Quest Spring establishes
likeness and palette for later Quest wardrobe. Use the approved outfit in scope for an expression, splash or sprite.
Open Original references in Base Art for the source-franchise full-body image and profile portrait.
Both albums use the existing Ranker reference library. The roster marker is `roster/farm-spring-start.json`. Each actor’s `character.json` contains the source
and SHA-256 in `farmSpringReference`. Resolve `farm-roster` paths under `content/uma-farm/roster` and
`shared-cache` paths under `content/reference-cache/farm-spring`. Both games share the same source file.
Leave pending references marked pending until an approved Farm plate is available. Record new universe
approvals in the normal album manifests after owner review.
Once Cyberpunk slots 01–05 all have owner-approved selections with matching approval hashes, the local Base Art
album hides the Farm Spring section. Keep the source file and actor pin available for traceability. The actor's
original franchise references stay visible. The [Cyberpunk first-set workflow](uma-cyberpunk.md#create-the-first-complete-base-art-set)
covers ten authored slots, including Mechanic Work, and the Swimsuit import from Farm. Use the same wearer's approved Cyberpunk Spring
to carry likeness and palette into the [seasonal biome looks](uma-cyberpunk.md#seasonal-outdoors). Follow the Cyberpunk guide's bare-neck rule
for Outdoors and Biker, including when revising an approved plate.

The previous local art is in `U:/workspace/uma-art-authoring/archive/2026-12-10-farm-spring-reset`, outside the
active gallery and publisher roots. Verify the scope of a future publishing dry run against the hosted
catalog before applying it.

## Gallery and publishing paths

In the Local Art Gallery, `/character-art/<universe>/<board>/<actor>` opens Base Art. Sections such as
`/expressions`, `/splash-art` and `/sprites` extend that actor URL. Platform publishes
`character-art/<universe>/<board>/<category>/board-index.json` with exact references to the approved media.
Enemy Art uses `enemy-art/<universe>/<category>/`.
The main Character Art franchise lists show Tier 1–4 in all three games. The **DLC** tab exposes the installed DLC bands
with the same direct album URLs. Reference-only albums can appear in the
gallery before a baseline is approved. Farm Spring intake
verifies the original full-body and profile references. Cyberpunk and Quest can use the wearer's approved Farm
Spring through the shared reference paths above. `pnpm quest:albums --dry-run` previews the Quest downstream
sections across the installed roster, including legacy album records. Quest `--dlc 1` selects DLC 1 (T5).
The compatibility fallback for records without band labels uses T6.
The current game publishers collect approvals from their established art source collections.
Use canonical game names with `pnpm albums`, `pnpm ranker:albums --universe`, and `pnpm run publish`.
`pnpm run publish uma-quest --dry-run` uses the current Quest publisher and leaves the retired archive outside the selection.
Publish Quest separately from a bulk Farm and Cyberpunk run.
The gallery, albums, and publishers read the canonical workspaces on the shared Windows drive. Open saved local review URLs
as usual. The gallery resolves them directly to the canonical roster. For old filesystem bookmarks, open the corresponding
`content/<game>/roster` or `content/<game>/work` folder.
Use `pnpm layout:move <universe>` to preview a migration on an older installation. The migration command can leave
temporary filesystem links while older sessions switch paths.
Generated indexes, receipts, and temporary exports stay under ignored `content/`. Shared reference and publication caches
retain their existing locations.
