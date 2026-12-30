# Local character albums

Use the v2 contract in `src/art-address.ts` and the importer in `src/album-selection.ts`. The reviewed key is the game, section, slot, stable album subject and form. Use the same address for creation, review and export. The splash changes only the final form and pins the full approved base digest. Check the technical selection against the current approved bytes even when an older board is present. Keep the historical evidence unchanged. A missing pin, an alternate scene or a digest disagreement holds the selection until resolved.

Use Base Art, Splash Art and Expressions in that order. Group standing looks by Seasonal, Date, Combat and Other. Keep the five Date slots in the registry order. Every actor has a single set of 11 expressions pinned to the current same-game Spring base. Changing Spring invalidates that set. Changing another outfit only affects its dependent splash.

Farm's retired wedding outfits stay outside the active gallery and refresh. Preserve ceremony and relationship content. Retirement evidence tracks each candidate and its inbound references. Permanent cleanup requires a separate dependency review.

## Selecting a reviewed revision

Use the normal ignored run directory as the first argument to `node --import tsx tools/album-workflow.mjs`. The next argument selects one of these local operations.

| Operation | Additional inputs | Effect |
| --- | --- | --- |
| `create` | Canonical ID and SHA-256 | Derive the proposed object key and check registration of the standing look. |
| `review` | ID or canonical object key | Read the selected revision and its dependencies by digest. |
| `approve` | ID and exact original SHA-256 | Validate an existing approval reference. New selections require the normal review. |
| `verify` | ID or canonical object key | Reopen the selected bytes and verify the originals on disk. |
| `refresh` | Current local index digest when changing an existing selection | Preview an offline gallery update. Add `--apply` after a clean preview to atomically activate the verified local index. |
| `publisher-preview` | None | Check destination-key uniqueness locally. Requires a matching verification receipt. |

Keep a source path, technical reference, exact image hash and dimensions for each active row. The local gallery serves the reviewed key through the same registry as the verification and preview tools. A legacy board cannot change a selected revision. Board refresh passes the retirement filter before retaining a label hint. Special looks and alternate scenes require their own registration and explicit evidence.

## Date provenance

Resolve active local album originals even if the older published board omits an entire look. Require exact actor, outfit, scene, revision and image hash. Match an explicit wardrobe pin before using an exact registered variant or a versioned wardrobe input. Keep the fitting image and any additional source dependencies separate from the selected standing base. A conflicting base pin takes precedence over variant similarity. Hold unverified pairings for revision review. Keep their approved images and preserve every existing receipt.

### Farm Work

The standing Work outfit and the finished Work scene are the two active album roles. Use the selected standing revision for the album dependency. A working base is a temporary fitting image. Its wardrobe and pose can differ from the standing outfit. After the splash is final, mark working plates as temporary production material and keep their technical source links for provenance. Exclude them from album selection, refresh and publication. Flag their separate paths for archival review, preserving shared images and active revisions.

For a reviewed pair, bind both exact image digests to the actor and slot. Keep historical wardrobe pins as source evidence. Reopen the decision when either selected digest changes. A fitting image alone cannot verify a pair.

## Gallery, references and checklists

Use `pnpm gallery` on the configured loopback port. Open **Album checklist** from each game's page.
Open Farm, Cyberpunk or Quest, choose Tier 1–4, then All groups or Group 1–5. Filter by actor, tier, group, look or art ID. The checklist uses the same roster order. Each date cell opens the corresponding scene,
and the scene links back to its selected base. Reordering the roster changes display order only.
Generated checklists and the application read the same active revisions.

| Local command | Purpose |
| --- | --- |
| `pnpm albums:checklist` | Generate the ignored HTML and JSONL checklists from the installed index. |
| `pnpm albums --check` | Compare generated output with the saved checklist without changing files. |
| `pnpm albums:check` | Render every base, scene, expression tab and compare media links and date anchors. |
| `pnpm gallery:refresh` | Refresh from the selected local albums. The optional `--import-legacy` action reads the earlier published boards only. |
| `pnpm albums:workflow <run> verify <id>` | Recheck a selected image and its registered dependencies. |

Keep cast placement and technical coverage separate. The roster generator controls placement. The album checklist
counts available bytes and exact date pairs directly from the selected catalog.

Set `UMA_ALBUM_CHECKLIST` to choose a technical folder under `content/album-migration/`. The default is `local-albums`. Use a short lowercase name with hyphens.

### Spring expression selection

Use the eleven keys in `src/spring-emotes.ts` and retain the exact approved PNG for each. Validate game, stable actor, emote, Spring ID and Spring digest together. A changed Spring or incomplete set blocks installation. The expression tab reads only the current selection. Older outfit portraits, recipes, sprites, Duos and Farm wedding looks are retired across the local gallery.

Run `album-expressions` in a fresh ignored directory, then preview `album-components` and use its guarded installation with the prior digest. Run `--verify` for a cold source and key readback. Refresh the checklists, run `pnpm albums --check` and `pnpm albums:check`. Preserve prior receipts and shared sources.
