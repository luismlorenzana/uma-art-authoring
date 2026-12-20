# Farm Wedding authoring

Use one shared set of five approved Wedding ceremony gowns across UMA, GEN, HSR, WUWA, and ZZZ. The
[approved Wedding review](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/wedding?board=uma) shows the
reference lineup. The normal local register at `content/uma-farm/work/wedding/style-library.json` pins the exact
approved review version and the garment and `UMAVAR01` fit PNGs by path, dimensions, and SHA-256.

| Variant | Within-tier spots | Construction |
| --- | --- | --- |
| `VAR01` | 1 and 6 | Layered floral A-line, scalloped sweetheart V, and small sash |
| `VAR02` | 2 and 7 | Mirrored satin straps and a centered wrap V above a diagonal floral skirt |
| `VAR03` | 3 and 8 | Folded off-shoulder satin, botanical embroidery, and a clean waist seam |
| `VAR04` | 4 and 9 | Dipped V, soft organza cap sleeves, narrow sash, and a draped skirt with a lily spray |
| `VAR05` | 5 and 10 | Strapless sweetheart bodice, uninterrupted pointed basque waist, and embroidered satin |

Assign in order by the wearer’s within-tier Ranker spot. Start the sequence again in each tier on each board.
Keep the five reference wearers on their approved variants.

```powershell
pnpm farm:wedding --check
pnpm farm:wedding --queue --board gen --tier 1
pnpm farm:wedding --actor <ranker-id> --board <board>
```

`--check` verifies the five exact review approvals, the garment PNGs, and their shared fit pin. Use `--queue` with
`--tier 1` through `--tier 4` for an official batch. `--actor` resolves the wearer’s approved Spring plate, assigned gown, shared fit, and
current Wedding look. If the result says `Awaiting approved Spring`, approve the wearer’s Spring base first.

Use the **wearer’s approved Spring plate** for identity, head scale, hair, eyes, ears, tail, ornaments, and color
palette. Use **UMAVAR01** for torso, shoulders, hips, legs, stance, and framing. Use the **assigned Wedding plate**
for the cut, sleeves or straps, waist treatment, drape, embroidery placement, and veil. Adapt the accents, ribbon,
flowers, trim, and hardware to the wearer’s palette. Keep the ribbon treatment specific to the variant, with clean
waists on `VAR03` and `VAR05`.

Use `VAR01` as the shared visual target for neckline exposure and the amount of one leg visible through the skirt
opening. Keep the distinct neckline shapes and the approved `VAR04` shoulder line with flat organza cap sleeves.
Use small floral embroidery, a veil that falls behind the shoulders, secure opaque bodice construction, and a full
ceremony-length skirt. Frame the full figure, veil, hands, shoes, and train. Re-author from the pinned references
if edits start to shift the wearer’s identity or proportions.

Save versioned candidates, exact prompts, and reference checksums under ignored `content/`. Show the trial on the
wearer’s board in the [Wedding reviewer](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/wedding), with
the assigned `variantId`, the pinned gown as its pattern, and the current Wedding look for comparison. Follow the
[Farm character approval workflow](farm-character-authoring.md) to select the exact PNG in the wearer’s album.
Use the `wedding` outfit key for the ceremony gown and its downstream expressions and splash art.

## Cathedral Wedding splash

Use the [approved Cathedral platform composition](../content/uma-farm/work/wedding/cathedral-splash.json)
as the shared staging reference for the Wedding ceremony across all five boards. The lock pins the
selected PNG and its exact approval. Use `sceneId: "wedding"`, `outfit: "wedding"`, and
`expression: "tearful-joy"`.

```powershell
pnpm farm:wedding --splash-queue
pnpm farm:wedding --splash-queue --board uma --tier 1
pnpm farm:wedding --splash --actor <ranker-id> --board <board>
```

1. Start with the wearer’s current approved `BASE10` plate. Author Tearful Joy on its exact neutral
   using the [portrait-first workflow](workflows/portrait-first-expressions.md). Keep direct eye
   contact, a joyful smile, and small tears at the lower outer eye corners. Review the fitted standing
   plate and portrait together. Record the owner’s approval against the exact PNGs before authoring
   the splash. Save the versioned `study.json` under the actor’s
   `dialogue-portraits/wedding-tearful-joy/vNNN/` and select the approved version in that expression’s
   `active-study.json`. The `wedding` state records `sourceBaseSha256`, `neutral`, `finished`, and
   `fullBodyPreview`. Its approval row pins `neutralSha256`, `finishedSha256`, `fullBodySha256`, and
   `sourceBaseSha256`.
2. Use the wearer’s approved expression-fitted standing base first, her approved Tearful Joy portrait
   second, and the pinned Cathedral splash third. `--splash --actor` verifies those inputs and returns
   them in order when the expression matches the current Wedding plate. The Cathedral reference
   supplies the camera, raised platform, lighting, and environment. Each wearer supplies her own
   identity, figure, gown, and colors.
3. Frame her full length in a horizontal 16:9 scene, centered on the raised sanctuary platform in
   front of the altar. Use a level eye-height camera and direct gaze into the lens. Show the stone
   steps in the foreground, with both shoes and the complete train on the top landing. Preserve both
   ears, hands, veil, and tail in frame. Use the reference’s relaxed empty hands, pale Cathedral
   stone, stained glass, and soft window light.
4. Save `wedding-cathedral.png`, the exact prompt, approval pins, and separate splash verdict under
   the actor’s `splash-art/`. Use `scene: "wedding"` and `outfit: "wedding"` when selecting the
   owner-approved splash in the album.
