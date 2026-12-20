# Farm Kimono authoring

**The Spring-anchored VAR01 is the approved BASE07 Kimono design.** Apply it to the official Tier 1–4 roster across
UMA, GEN, HSR, WUWA and ZZZ. The album and delivery key is `kimono`. The
[Kimono reviewer](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/kimono#kimono-reference)
shows the official plate on every board. The ignored register `content/uma-farm/work/kimono/style-reference.json`
pins the exact approved plate, its Spring source, and the garment detail sheet cropped from that plate by path,
dimensions and SHA-256. The Garden Party fit pin documents the earlier proportion reference.
The compact [Tier 1](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-1/kimono),
[Tier 2](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-2/kimono),
[Tier 3](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-3/kimono) and
[Tier 4](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/tier-4/kimono) lineups show one current
review plate per wearer in Ranker slot order on each group's tab.

## Resolve the inputs

```powershell
pnpm farm:kimono --check
pnpm farm:kimono --queue --board uma --tier 1
pnpm farm:kimono --actor <actor-id> --board <board>
```

`--check` verifies the exact review approval, source images, and installed Ranker roster count.
Use `--queue` with `--tier 1` through `--tier 4` for an official batch. Actor lookup returns the
ordered `authoringInputs`, with the wearer's latest approved full Spring PNG first and the official garment detail
sheet second. It also returns the current BASE07 album look when available. If Spring is pending, resolve it through the
[Farm character workflow](farm-character-authoring.md#outside-character-intake) before authoring Kimono.

## Author the full-body plate

1. Read the wearer's `character.json`. Use the entire approved Spring PNG as the image to dress, with its native
   portrait canvas, ear-to-sole scale, camera and stance. Preserve the face contour, eye spacing, head scale, skin,
   hair, ears, tail, identity ornaments, shoulders, waist, knees, ankles and hand position. Match the wearer's own
   color identity.
2. Use the official garment detail sheet for the cut, fabric overlap and coverage. Carry over the relaxed off-shoulder
   drape on both upper arms, the crossed V and the wearer's left panel overlapping the right. Fit the long squared
   sleeves, broad obi and narrow obijime cord to the Spring figure. Recolor the silk, floral and firework accents,
   lining and sash around the wearer's own palette.
3. Keep both panels ankle length. Match the official upper-thigh opening, secure overlap across the hips, two visible
   fabric edges, tabi and zori. For review, display Spring and the trial at the same ear-to-sole height with proportional
   face crops. Compare head and face width, eye spacing, shoulder and waist placement, and leg length. Compare the
   garment cut directly with VAR01 and save the trial at the Spring plate's native aspect ratio.
4. Save the native PNG, exact prompt and the ordered reference paths and hashes under ignored `content/`.
   For a gallery trial, use `content/uma-farm/roster/outfit-reviews/kimono/vNNN/candidate/manifest.json` with
   the wearer's board and actor ID, `variantId: "VAR01"`, and the pinned design donor and PNG as the `pattern`.
   Show the current BASE07 plate alongside the trial, or the wearer's approved Spring plate when BASE07 is pending.
   Set `tierBoardVersions.<tier>.<board>` in `active-review.json` to the active study for a tier-specific batch.
   Use the official tier keys `T1`–`T4`, and preserve the other selections in the pointer.

Select each finished wearer PNG for Base Art through the
[exact-image approval workflow](farm-character-authoring.md#design-and-review-the-baseline).
Use that wearer's approved BASE07 image for matching expressions or Kimono splashes.

For a reviewed standing replacement under the actor's `base-art/kimono/vNNN/candidate/`, install the exact approved
PNG into the active character wardrobe using both the candidate and current BASE07 digests. If the study includes a
Loving fit pinned to the new plate, the command selects it as the working reference for Kimono Confession.

```powershell
pnpm farm:kimono --actor <actor-id> --board <board> --install-base <vNNN> --approved-sha256 <candidate-sha256> --replaces-sha256 <current-base-sha256> --approved-on <YYYY-MM-DD>
```

Use `--dry-run` to verify the selected plate, the new candidate, and its optional Loving fit before installing.

## Kimono Confession splash

Use the [locked festival composition](../content/uma-farm/work/kimono/confession-splash.json) for BASE07 across all five
boards. The lock verifies the exact composition PNG against its owner-approved Splash Art entry. Use
`sceneId: "kimono-confession"`, `outfit: "kimono"`, `expression: "loving"` and the filename `kimono-confession.png`.

```powershell
pnpm farm:kimono --splash-queue
pnpm farm:kimono --splash-queue --board uma --tier 1
pnpm farm:kimono --splash --actor <actor-id> --board <board>
```

1. Pin the current, approved BASE07 plate. Use it for the wearer's individual head scale, shoulders, proportions,
   ornaments, colors and VAR01 cut. Use the matching Kimono Loving portrait for softened lids, warm cheeks and a small
   closed-mouth smile. If the gallery portrait comes from an older plate, fit Loving to a neutral crop of the current
   approved plate using the [Farm expression workflow](farm-life-expressions.md#prepare-splash-references). Record the
   fitted PNG under a normal versioned study and select it with the actor's `dialogue-portraits/kimono-loving/active-study.json`.
   The selection stores `schemaVersion: 1`, `actorId`, `outfit`, `expression`, `status` (`working` or `approved`),
   `sourceBaseSha256`, and a `portrait` pin with `path`, `width`, `height` and `sha256`. An approved portrait also carries
   `approval.status`, `approval.by` and `approval.imageSha256`. Continue splash authoring from a verified working fit.
2. Use the three inputs in order: full-body BASE07, fitted Loving, and the approved composition. The composition supplies
   the centered frontal camera, full-figure crop, layered pillows on an outdoor festival terrace, and warm paper lanterns
   against cool indigo night lighting. Keep the shoulders and arms resting naturally. Both knees are comfortably raised and
   apart at similar heights, with the feet supported on separate cushions. Keep the full head and ears in frame, the face
   level and square to the lens, and both pupils looking at the camera. Lay the tail naturally along the pillows.
3. Preserve the off-shoulder crossed gold-edged collar, broad obi, narrow matching cord, long squared sleeves, and the
   left-over-right wrap with its original offset opening over the wearer's right leg. Drape the two distinct ankle-length
   panels around the bend of the legs with secure coverage at the hips. Compare the seated hem and panel placement to
   the locked composition. Both raised knees and shins should be visible to the same extent as in the reference. The
   opaque overlap covers the hips and lap, hangs between the knees, and reaches the cushions. The outer folds fall
   behind the legs. Inspect the head-to-body scale, limb lengths, pillow contact, hem, feet and gaze at native size
   against the current base, fitted expression and locked composition.
4. Save candidates under `splash-art/kimono-confession/vNNN/candidate/` with their study and local review. After owner
   approval of the exact PNG, install it in the next version of the actor's Splash Art album.

```powershell
pnpm farm:kimono --actor <actor-id> --board <board> --install-splash <vNNN> --approved-sha256 <candidate-sha256> --approved-on <YYYY-MM-DD>
```

Add `--dry-run` to validate installation without changing the album. Supply `--replaces-sha256 <current-sha256>`
when replacing a previously approved splash. Use `--composition-reference` on the owner-selected composition anchor
to create its shared lock from the installed approval.
