# Farm Winter wardrobe authoring

Winter uses the wardrobe key `winter` and the [shared ten-variant lineup](farm-seasonal-authoring.md). Garden Party `UMAVAR01` supplies the common fit. Winter `UMAVAR02` supplies the neckline benchmark. The ten pinned Winter designs set each coat's length, shape, and layers.

## Find the assigned design

```powershell
pnpm farm:winter --check
pnpm farm:winter --styles --board hsr
pnpm farm:winter --queue --board wuwa --tier 1
pnpm farm:winter --actor <actor-id> --board <board>
pnpm farm:winter --board zzz --tier 2 --spot 6
```

Match the installed within-tier spot to `VAR01`–`VAR10` on every board. `--check` verifies the ten assignments, their exact images and statuses, and the locked fit references. `--styles` lists the shared references. Use `--queue` with `--tier 1` through `--tier 4` for an official batch. A pending master uses its verified mapped construction pattern, with the candidate identified separately.

Actor and slot lookups also return the wearer's approved Spring identity, palette, figure fit, neckline benchmark, and current Winter album image when available. Start with the [Spring identity workflow](farm-character-authoring.md#outside-character-intake) when the wearer is awaiting approved Spring.

## Author the full-body Winter look

1. Use the wearer's approved Spring plate for face, eyes, hair, ears, tail and accessories. Read `character.json` and
   follow `authoringNotes`. Transfer the assigned Winter design's garment construction into the wearer's colors,
   including the coat shell, lining, knit, legwear and hardware. Use the current Winter album image for established
   color or material cues where it helps with the transfer.
2. Use the Garden Party plate for head scale, natural shoulders, torso, hips, leg proportions and relaxed stance.
   Check those proportions at matching figure height. Allow room for winter insulation and cloth folds while keeping
   the same underlying fit. Frame the full figure from ear tips through both boot soles.
3. Match the assigned neckline shape and its approved width and depth. Use the Winter benchmark to judge how the
   neckline reads at full-body scale. Keep the V clean and clearly visible on V-neck variants, and preserve a different
   neckline where the assigned design uses one. Keep the neckline clear of scarves and neck wraps.
4. Use the assigned coat's length, structure and winter-weight fabric. Keep coats open enough to show the knit.
   Use lined trousers or a skirt over continuous opaque leggings. Trousers follow the thigh, knee and calf shape and
   taper naturally into covered footwear. Leggings continue behind skirt openings and into the boots. Check coat hems,
   pocket placement, cuffs, and ankle coverage at native resolution.

## Review and select new art

Save the native PNG and exact generation prompt in a new version under the actor album or the shared Winter reviewer.
Record the installed Ranker revision, board, tier, spot and variant ID, each reference role and exact path and hash,
plus the output dimensions and hash. Keep art, cast records, prompts and approvals under ignored `content/`.

Shared trials use `content/uma-farm/roster/outfit-reviews/winter/vNNN/candidate/`. Compare against the wearer's current
Winter plate or the approved Spring plate when Winter is pending. Set the current board version in `active-review.json`
after verifying the candidate. Record approval against the exact PNG. For a character album selection, follow the
[normal Base Art selection steps](farm-character-authoring.md#design-and-review-the-baseline) and record the variant
and figure fit in `winterStyle: { variantId, fitSha256 }`. Update a [shared Winter pin](farm-seasonal-authoring.md#review-approve-and-select) when the owner approves an exact replacement for that VAR.
