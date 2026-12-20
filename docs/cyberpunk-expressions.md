# Uma Cyberpunk facial expressions

Use the [portrait-first workflow](workflows/portrait-first-expressions.md) with the wearer's
[approved Cyberpunk wardrobe](workflows/uma-cyberpunk.md#character-authoring-sequence). Start from the literal
525 × 700 Neutral crop for the outfit. Review the exact finished portrait against that Neutral and the selected
acting reference before packaging. Use the actor's approved Farm acting pair when it matches the scene.
Export the approved result as a verified face tile or whole portrait.

## Plan the batch

Open the wearer's local **Base Art** and **Expressions** albums. Resolve them by franchise board and stable
Ranker ID. The planner reads the crew, boss, or lieutenant approval collection for that identity, checks the
selected PNG hashes and dimensions, and keeps the existing outfit key on every row. A pending Base Art slot
appears with an empty source. Author from a verified, owner-approved source.

```powershell
pnpm cyberpunk:expressions plan --board uma --actor '<ranker-id>'
pnpm cyberpunk:expressions plan --board uma --actor '<ranker-id>' --looks '1,4' --out 'content/uma-cyberpunk/work/expressions/v001/plan.json'
pnpm cyberpunk:expressions plan --board uma --actor '<ranker-id>' --looks '7,8,9'
```

Use this expression map for the numbered wardrobe. Outdoors carries the broad social range and Pajamas
carries the quiet and affectionate range. The default plan covers 01–05. Request 07–09 by number to review
expressions from each exact approved seasonal outfit. Pilot Suit and Body Armor cover duty and combat beats. Add a
scene-specific expression when the script calls for it.

| Base Art | Scene coverage | Review set |
| --- | --- | --- |
| 01 Spring | City, social, romance | Neutral, Happy, Laughing, Surprised, Thinking, Sad, Angry, Worried, Determined, Pouting, Shy, Tender, Flustered, Loving, Tearful Joy |
| 02 Biker | Riding, street encounters | Neutral, Happy, Determined, Guarded, Defiant, Relieved |
| 03 Pilot Suit | On-duty dialogue, piloting | Neutral, Determined, Angry, Relieved, Stern, Guarded, Defiant |
| 04 Pajamas | Off-duty, bedtime, quiet or affectionate dialogue | Neutral, Happy, Laughing, Surprised, Thinking, Sad, Tender, Loving, Tearful Joy |
| 05 Body Armor | Combat, alerts, mission aftermath | Neutral, Determined, Angry, Relieved, Stern, Guarded, Defiant, Startled, Distant |
| 07–09 Summer, Fall, and Winter | Biome travel and social dialogue | Same range as Spring, using the matching seasonal neutral |

Compare duty reactions side by side. Determined holds a firm forward gaze. Stern uses a level gaze and a
controlled mouth. Guarded checks to the side with tension in the lids. Defiant holds eye contact with a
restrained, closed mouth. Relieved releases tension in the brow and mouth. Startled reacts abruptly to an
alert. Distant keeps an unfocused gaze and low facial tension.

## Validate an existing Farm-derived layer

Use this section to verify or recover legacy approvals that already name a face layer and mask. Use the
portrait-first workflow for fresh expression edits.

1. Resolve the same actor by Ranker ID in Farm. Use their selected `dialogue-portraits/active-study.json` and
   its active portrait manifest, or their approved rows from `content/uma-farm/roster/dialogue-portraits/`.
   Confirm the exact owner approval for the Farm neutral and each expression. Pin the approved neutral and
   edited pair, face, mask, outfit, and placement by content-relative path and SHA-256. Spring supplies the
   core acting set. For an existing approved Sleepy state, use its approved Pajamas 1 neutral and expression together. Some compact
   Farm collections retain the neutral, face PNG, and recipe. Recompose the approved pieces for comparison
   and verify the recorded RGBA digest when available. Use the face PNG's embedded alpha to recover the mask
   for a new study, and record the new mask hash alongside the original face pin.
2. Make a literal **525 × 700** upper-body crop from each approved Cyberpunk outfit. Measure an integer
   origin for the native **224 × 224** face tile in the crop. Check the exact brow, fringe, eye-to-mouth
   spacing, jaw, and skin color against the Farm pair. The same Farm base style supports the same acting,
   while the measured target decides which face bytes can transfer. Test the fit separately on each outfit.
3. Reuse a Farm face and mask unchanged when both match the Cyberpunk portrait at a single integer placement
   and the rendered result passes inspection. For a mismatch, edit the target Cyberpunk neutral tile and use
   a matching Farm neutral-and-expression pair as the acting reference. Hold the crop, likeness, head angle,
   hair, and palette fixed. Record the exact prompt, ordered inputs and their hashes, original generation,
   landmark registration, and any single resize to native size before preparing the straight-alpha layer.
4. Composite at the recorded origin with no scaling or rotation. Use one unscoped layer per compatible
   expression, or use `outfitScope` to pin per-outfit fits. Check that the opaque mask covers both the old
   and new brows, eye and mouth footprints. Preserve opaque fringe, nose, chin, costume, and outside-mask
   pixels. Compare brows, lips, and both pupils at native size and check acting at dialogue size.
   For a brow-led expression, compare the visible brow's position and slope with Neutral. If the neutral
   line still reads underneath, clear its ink and light rim in the exposed skin before placing the new
   stroke. Check that the stroke connects cleanly to the fringe where the hair covers it.
5. Match the face layer's broad skin tone and cheek warmth to that outfit's exact neutral crop. Keep deliberate
   blush continuous across the face where the expression calls for it. Keep duty reactions close to the neutral
   complexion, and check the nose and cheeks together for visible mask edges or uneven flush.
6. Calibrate the two irises independently against the outfit's neutral. Compare hue and midtone brightness in
   the colored iris, preserving pupil darkness, highlights, and intentional differences between the left and
   right eyes. Hold the jaw, cheek outline, nose shape, and opaque fringe at their neutral geometry. Keep the
   acting inside the eyebrow, eyelid, and mouth footprints. A change in skin color for blush can follow the
   original face shape.

## Review and install existing face-layer approvals

1. Keep each actor's `dialogue-portraits/vNNN/` study beside their Cyberpunk character album. Keep shared
   plans under `content/uma-cyberpunk/work/expressions/`. Use the [standalone review template](templates/farm-expressions-review.html)
   with the Cyberpunk outfits, exact candidate PNGs, and source links. Review the main acting set on Outdoors
   and show fitted examples from Pajamas and visible-face duty outfits. Bring forward exact prior approvals
   for the same source, face, placement, and result. Unreviewed combinations remain candidates.
   Before extending a face fit to another outfit, compare a quiet expression, a strong expression, and a
   side glance against the exact neutral in the reviewer. Inspect the eye opening, iris, fringe overlap,
   cheek contour, and jaw. If a transferred layer changes the likeness, make a fresh edit from that
   actor's Cyberpunk neutral and confine the fit to the features that move.
2. Give the study manifest the Ranker `actorId`, plus `characterNames`, `outfits`, `expressions`, `faces`, and
   `assets`. Each asset uses the stable library `character` key and the approved wardrobe `outfit` or `look`
   key as `outfit`. Record `sourceAssetId`, `sourceSha256`, `base`, `baseSha256`, `crop`, `position`, and
   `outputs`. Record `file`, `sha256`, `mask`, and `maskSha256` on each face. Use `faceSha256`, `position`, and
   `rgbaSha256` on each output. When including a saved preview PNG, also record `image` and `sha256`.
   File pointers resolve relative to the manifest. See the planner for the current slot-to-outfit mapping.
3. Run the saved-piece check against the exact wardrobe source and study. It verifies literal neutral pixels,
   approved wardrobe hashes, coverage, native sizes, mask alpha, and exact recomposition. Do the feature-guard
   and visual checks at review size as well. Use `--looks` to match the scope of the review.

   ```powershell
   pnpm cyberpunk:expressions check --board uma --actor '<ranker-id>' --looks '1,4' --manifest '<actor-study>/manifest.json'
   ```

   Open the actual review page at native size and compare each distinct expression with its outfit's neutral. Use
   the composited review PNG for any screenshot or contact sheet and record the source PNG hash. A source
   acting sheet shows the intended reaction. The reviewed composite decides the fit. Record palette and
   protected-region findings by outfit and expression. Show the previous exact PNG beside a revised state.
4. Record the owner's explicit verdict against the exact pieces and reviewed state hashes. Set the study's
   `approval.status` to `approved` and `approval.by` to `owner`. Mark approved neutrals with
   `neutralOwnerApproved` and approved outputs with `ownerApproved`. Repeat the check with `--approved`.
   For a partial verdict, copy only the states covered by it and preserve their exact hashes. Keep corrected
   versions awaiting their own verdict.
5. Install the accepted pieces in fresh version paths under `content/uma-cyberpunk/roster/dialogue-portraits/`.
   Merge the actor's approved rows into the existing `manifest.json` and owner `approval.json`. Keep the
   shared collection's accepted records for other actors and outfits. The approval receipt keys entries by
   `character` and `outfit` and pins `baseSha256`, plus each output's `expression`, `faceSha256`, `position`,
   and reviewed `sha256` or `rgbaSha256`. Preserve the previous records and paths in history. Resolve the
   remapped file paths against the shared manifest and repeat media and composition checks.
6. Open `/character-art/uma-cyberpunk/<board>/<ranker-id>/expressions`. Verify each outfit selector exposes
   its recorded states, the outfit's neutral and expression agree, and the sealed helmet shows Neutral only.
   For an outfit-specific splash, pin the reviewed Cyberpunk expression that fits the selected Base Art hash.
   Publishing and game changes require a separate request.
