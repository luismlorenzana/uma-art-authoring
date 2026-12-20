# Portrait-first expression workflow

Approve the finished expression PNG at the game's portrait framing. Use the same image for the portrait, face
zoom, and delivery comparison. The neutral remains a literal crop of the approved outfit. Record the stable actor,
outfit and expression keys, and pin the exact neutral and finished PNGs by SHA-256.

1. Pin the selected outfit's Neutral as the edit target. When a same-actor approved expression exists, use its
   own Neutral and finished expression together for acting. Start with the actor's selected Farm Spring pair
   for a shared expression and keep the target outfit's Neutral for likeness, angles, color, and fit. Preserve a
   scene-specific reference when its acting differs. For a new expression, record the scene cue and decide which
   brows, eyelids, gaze, and mouth features should move before editing. A changed Neutral requires a fresh fit.
2. Save a `study.json` with `schemaVersion: 1`, `kind: "portrait-first-study"`, and `states`. Give each state
   `character`, `outfit`, `expression`, `neutral` and `finished` pins (`path` relative to the study and `sha256`),
   and a native `faceWindow` with `x`, `y`, `width`, and `height`. The current windows are 224 × 224. Save
   generated artwork, the exact prompt, source inputs, and any registration in the ignored versioned study.
   For a fixed jawline or other feature that must stay identical, pin a `protectedPixels` PNG at the portrait's
   native size. Trace the protected area on that outfit's exact Neutral, including both sides of the jaw. Its
   nonzero alpha marks pixels that must match Neutral in every state. Apply the same check during readback of
   existing expressions used as cross-game references. Record an acting pair in `actingReference` with
   `neutral`, `expression`, and the source pair's own `faceWindow`. The two pins use the same format as the
   target pins. Record the intended beat in `sceneCue`.
3. Review the art before packaging. Start with one understated expression such as Tender, one side glance
   such as Shy, and one brow-led reaction such as Angry or Defiant. Include Flustered where it belongs in the
   outfit's expression map to test intentional cheek color. Use the planner for coverage after these pass.

   ```powershell
   node --import tsx tools/portrait-delivery.mjs art-review --manifest '<study-dir>/study.json'
   ```

   Open `art-review.html` and switch between Neutral and Candidate at the same framing. Review the full
   portrait and matching face zoom. Record art findings against the outfit, expression, and exact finished
   hash in the ignored study. Revise the source PNG when any of these checks fails.

   When both games share an expression set, compare every finished Farm and Cyberpunk pair side by side
   before sending the set for owner review. Use each outfit's Neutral to compare the change in gaze, brows,
   mouth and expression strength. Record any deliberate difference in acting against the two finished hashes.

   | Check | What to look for |
   | --- | --- |
   | Acting | Tender stays soft at dialogue size. Shy preserves the intended gaze in both eyes. Defiant uses the brow and eye contact with a restrained mouth. For a brow-led cue, confirm the visible brows move where the reference calls for it. |
   | Brow and mouth | Each brow has one clean stroke at the expected angle. Inspect the old and new footprints, fringe overlap, mouth center and corners, and any leftover lip line. Inspect every open mouth at native size. Match the reference's visible teeth, upper shadow, and inner mouth color. Compare closed lip lines for unexpected darkening. |
   | Likeness | Compare both sides of the jaw, chin, nose, eye spacing, hairline, and each iris against the target Neutral. Verify colored iris hue and brightness even when eyelids or pupils move. |
   | Skin | Check the nose and both cheeks for light blocks, tonal bands, seams, and misplaced flush. Where the acting calls for blush, keep it local and continuous with the outfit's complexion. |

   The art review reports changes to protected pixels and candidates that still match Neutral. Those checks
   support the visual review of acting and likeness. Repair local defects on the finished portrait using the
   approved Neutral as the source for stationary details, and check the reassembled portrait at dialogue size.

   Review carried-forward portraits beside the exact outfit Neutral before including them in a new art review.
   Compare the mouth center and corners to the nose and chin, and check both brows and eyes at native size.
   When a visible shift appears, measure it on that outfit and check the other outfits that reuse the same
   acting source. Record the art finding and the delivery readback separately. An exact readback can reproduce
   a placement error in the saved portrait.
4. After the art review, create the candidate package and read it back. The decoded packaged pixels and alpha
   must agree with the finished PNG.

   ```powershell
   node --import tsx tools/portrait-delivery.mjs review --manifest '<study-dir>/study.json'
   node --import tsx tools/portrait-delivery.mjs check --manifest '<study-dir>/study.json'
   ```

   The exporter uses a literal tile when compositing it over the exact neutral reproduces the finished PNG.
   A change outside the window or an edit that removes neutral opacity can require a whole-PNG replacement.
   The replacement uses the finished PNG bytes directly. The receipt records the delivery PNG hash, placement,
   neutral hash, finished PNG hash and decoded RGBA hash. Use a fresh version for changes after review.
5. Record the owner's verdict in `approval` with `status: "approved"`, `by: "owner"`, and `states` containing
   `key` (character, outfit and expression joined by `--`), `neutralSha256`, and `finishedSha256`. Select only
   approved states for an approved handoff. Repeat the check with `--approved` before installing those states.
6. Run a local readback through the target game. Verify the same expression on two outfits with different delivery
   assets, return to Neutral, and check placement and framing at game scale. Compare the decoded packaged asset
   with the finished PNG again if the game packer changes the image format. Use a synthetic study to exercise
   replacement when the production study fits its tile. Follow the universe's publishing approval separately.

The Local Art Gallery Expressions tab uses `createPortraitRenderer` in [`portrait-pixels.mjs`](../../albums/portrait-pixels.mjs) to present
one complete frame. The gallery keeps the current frame visible while the next asset loads. Game adapters can pass an
outfit's Neutral or whole replacement, or its Neutral and a positioned tile, to the same renderer. A scene's speaker,
outfit selection, expression cue, and portrait framing remain part of the game adapter.

## Cyberpunk delivery

Merge accepted rows into the existing `content/uma-cyberpunk/roster/dialogue-portraits` manifest and owner
approval receipt under fresh media version paths. Keep all other outfits and approvals in the collection.
For a tile, install the verified tile as the outfit-scoped face at the receipt position. Mark the approved output
with `delivery: "tile"`, pin the finished PNG's hash, and link its saved image for album review. For a whole portrait, use
`delivery: "portrait"`, `image` and the finished PNG's `sha256` on the approved output. The approved base entry
also carries its neutral-derived `commandFrame` in native pixels (`x`, `y`, `width`, `height`). The release
index points the state to `portrait`, pins `baseSha256` and `approvedSha256`, and leaves `face` and `at` null.
Check the same state in Dialogue, Wardrobe and Command.

## Farm delivery

Merge accepted rows into the actor's existing approved portrait collection. Keep the full character family when
preparing a master data update.
Install distinct fitted tiles with outfit scope and preserve each exact face ID referenced by the approved state.
The Farm packer binds outfit-specific assets as `look-<outfit>-<expression>`. Keep the unscoped expression
fallback for intentionally shared legacy faces. Verify the fitted face positions, the game's cross-fade, and
lossless packaged readback. For the fixed-window Farm path, a portrait that requires replacement stays in review
until its target runtime supports replacement.
