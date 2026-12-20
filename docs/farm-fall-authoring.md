# Farm Fall wardrobe authoring

Fall uses the wardrobe key `fall` and the [shared ten-variant lineup](farm-seasonal-authoring.md). Garden Party `UMAVAR01` supplies the common fit. Fall `UMAVAR02` supplies the layering benchmark.

## Find the assigned design

```powershell
pnpm farm:fall --check
pnpm farm:fall --styles --board gen
pnpm farm:fall --queue --board wuwa --tier 1
pnpm farm:fall --actor <actor-id> --board <board>
pnpm farm:fall --board zzz --tier 2 --spot 6
```

Match the installed within-tier spot to `VAR01`–`VAR10` on every board. `--check` verifies the ten assignments, their exact images and statuses, and the locked fit references. `--styles` lists the shared references. Use `--queue` with `--tier 1` through `--tier 4` for an official batch. A pending master uses its verified mapped construction pattern, with the candidate identified separately.

Actor and slot lookups also return the wearer's approved Spring identity, palette, figure fit, layering benchmark, and current Fall album image when available. Start with the [Spring identity workflow](farm-character-authoring.md#outside-character-intake) when the wearer is awaiting approved Spring.

## Author the full-body Fall look

1. Begin with the wearer's approved Spring plate and `character.json`. Carry over the face, eyes, hair, ears,
   tail and identity accessories. Follow `authoringNotes` and apply the wearer's color identity to fabrics,
   trims, hardware and footwear. Use an approved Fall album image, when available, for established color and material cues.
2. Use the Garden Party fit for head scale, shoulders, torso, hips, legs and natural stance. Compare full-body
   plates at the same scale, with ears and soles in frame. Use the Fall layering example to show how a longer
   open outer layer sits over a crop with closed footwear. Follow the assigned design for the actual cut and fabrics.
3. Keep the design's neckline shape, width and depth, visible crop hem, and distinct jacket or cardigan construction.
   Keep the longer sleeves and jacket hem suited to the assigned design. Preserve fitted trousers where assigned,
   or the skirt and opaque leggings where assigned. Finish with the design's boots or closed shoes.
4. Check the jacket opening, cuff folds, sweater and skirt hems, and trouser-to-boot transition at native resolution.
   Use socks or tights where the approved design covers the ankles. Keep front wraps, pockets, belts and fasteners
   legible. If repeated edits affect the figure or soften the garment details, re-author from the pinned references.

## Review and select new art

Save the native PNG and exact prompt in an unused version under the actor album or the shared Fall reviewer.
Record the Ranker revision, board, tier, spot, variant ID, ordered source roles and hashes, and output dimensions
and hash. Keep real art and records under ignored `content/`.

Shared trials use `content/uma-farm/roster/outfit-reviews/fall/vNNN/candidate/`. Record the candidate and the
wearer's current Fall plate for comparison, or the approved Spring plate when Fall is pending. Update the board
version in `active-review.json` after verifying the candidate. Approval applies to the reviewed PNG's exact hash.
Selecting new art for a character album follows the [normal album workflow](farm-character-authoring.md#design-and-review-the-baseline).
Record `fallStyle: { variantId, fitSha256 }` on the selected album asset.
Update a [shared Fall pin](farm-seasonal-authoring.md#review-approve-and-select) when the owner approves an exact replacement for that VAR.
