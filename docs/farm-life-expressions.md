# Farm facial-expression workflow

Use the game's [expression packet](https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/her-look.md#approved-expression-authoring-packet)
and [outfit matrix](https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/her-look.md#minimum-facial-expressions-by-outfit).
The sibling checkout has them at `../uma-farm/docs/design/her-look.md`; numbered portrait keys are in
`../uma-farm/docs/story-pack.md`, under the household contract. Read those sources again when a scene changes.

Use the current authoring scope below for the outfit keys and review counts. Playful Pajamas and Wedding Night
are historical Character Art bases. The first numbered looks now carry their story coverage for new characters.
Existing owner-approved expressions remain approved and available.

Use the [portrait-first workflow](workflows/portrait-first-expressions.md) for fresh outfit-specific expressions.
Use its art review before building a delivery tile. The finished PNG is the approval reference. Use the
face-layer checks below for existing approvals and for diagnosing a tile export.
Use the owner's approved appearance and let the actual scene guide the acting. Additional expressions can be reviewed
when a scene needs their exact beat. Optional work already closed by the owner stays closed until reopened.

## Start from the current selection

For a ranked Farm batch, resolve the current placement by stable actor ID in the [Farm intake guide](farm-character-authoring.md#ranker-and-the-authoring-queue).
The four official tiers supply the art queue. The scene requirements come from the game and
the requested scope. Read the resolved album's approved outfit selection before planning its expressions.

For a Human, Elf, Devil, or Angel actor, verify the approved Farm baseline using the
[outside-character handoff](farm-character-authoring.md#outside-character-intake), then use the approved
Farm outfit for the expression work below.

Read the private Farm `README.md` and `handoff.md`, then the character's `active-study.json`, exact approvals and
composition recipe. Earlier versioned studies, pair runners and review boards are history, rather than a work queue.

Crop one neutral base from the approved full-body art for each selected outfit and save one reusable face layer per needed expression. Reuse approved
layers when the identity, head angle, hairline, jaw, skin tone and placement agree. A changed appearance can require
fresh layers. Keep established dimensions, literal native portrait crops, continuous facial masks, opaque old/new
feature coverage and one integer face placement per outfit. No scaling or rotation during composition.

## Author the face layer from a tile

Before starting an actor, compare a selected normal Uma expression with its Neutral, saved face layer, and mask.
Use the current approved portrait manifests and their recorded feature guards as the reference for mask geometry.
Measure the new actor's brow and fit the continuous mask before assembling the rest of the wardrobe.

Extract the character’s native 224 × 224 neutral face tile at the measured face position in her approved 525 × 700
portrait. Send it to ImageGen as the edit target, followed by a matching approved neutral and expression tile from
the same reference character. Use the reference pair for acting. Keep the subject’s facial anatomy, colors, head
angle and square crop fixed. Ask for a square expression edit every time. The approved full-body art supplies the
neutral crop and remains available for checking identity and outfit fit.

Archive the exact prompt, ordered tile hashes and original square output. Register the edit using unchanged
landmarks and record the transform. Resample the square output once to the native tile size when needed, before
applying the mask. Save the straight-alpha face PNG and matching mask, then composite them at the existing integer
position on the approved neutral base. Check that the mask fully covers the old and new features and that the nose,
chin, opaque fringe and all pixels outside the mask stay unchanged. Visually review the finished composite at
dialogue size and inspect the brow, fringe and mouth joins at native size. For a side glance, check that both pupils
track the same direction against an approved neutral-and-expression pair. Check that each expressive brow reads as
one line at native size. Include both the old brow footprint and its new position in the fully opaque part of the
same continuous face mask. Use local guards for the nose, chin, and fringe edges, and keep the mask feather away
from both brow strokes.

## Plan the reviews

```powershell
# The eight active standard looks. The plan prints JSON to stdout.
pnpm farm:expressions plan

# An existing character: carry every declared approval forward.
pnpm farm:expressions plan --manifest content/uma-farm/roster/characters/orchard-runner/v002/manifest.json

# Save a new private plan without overwriting an earlier one.
pnpm farm:expressions plan --out content/uma-farm/work/review-plans/v001/plan.json
```

Select each actor's active wardrobe version when using `--wardrobe`. Repeat the flag for each wardrobe, and add
`--manifest` when an existing portrait study has approvals to carry forward. The wardrobe inputs supply the
approved outfit selection that appears in the plan. The planner resolves older category slot IDs or titles
such as PJM01 and AN01 and flags conflicting slots.

The plan distinguishes
missing compositions, missing shared faces and reviews awaiting owner approval. Existing-approval counts report
manifest declarations; the saved-piece verifier and publication checks still validate the hashes. Planning grants
no approval and performs no pixel verification.

| Review scope | Minimum, including Neutral | Existing complete approvals |
|---|---:|---|
| Four seasonal outfits | 15 per outfit | Keep all 16 if already approved |
| Farm Work and Garden Party | 10 per outfit | Keep accepted additions |
| Wedding | 6 | Keep accepted additions |
| Swimsuit | 5 | Keep accepted additions |
The regular Spring portrait serves household nights. The Wedding portrait serves the wedding night.
Approved historical portrait and expression records stay with their archived studies.

## Prepare splash references

Use the character's approved portrait when its source hash matches the selected outfit. If it needs a new fit, crop
the current approved full-body outfit and reuse the approved face layer when its alignment and mask fit. Author the
matching expression when a reusable layer is unavailable. Verify the crop, mask, and rendered expression, then use the
result as a working reference for the splash. Record its exact hash and current approval status in the splash study.
Send the finished splash for owner review.

## Review and approve

Prepare each character’s required expressions as one review batch. Use the existing Dialogue Portraits viewer
for character and expression dropdowns, side-by-side comparison with the approved neutral, and a mask toggle.
Show the owner the complete expression set on one representative outfit, normally Spring. Follow the Spring review
set for this page. Verify mask placement, protected pixels,
and exact recomposition on every planned outfit state. Inspect the mask edges and face fit on each outfit and surface
any outfit-specific corrections for focused review. The owner can approve the reviewed batch or flag states for
revision. Carry accepted states forward from prior reviews by their exact hashes.

For a standalone batch, copy the [Farm expressions review template](templates/farm-expressions-review.html) into
the ignored study at `vNNN/candidate/review.html`. Fill its embedded `review-data` with the planned outfits, exact
portrait PNGs, normal source links, hashes, and recorded statuses. Use paths relative to the review page.
Include every planned state, including missing states and approvals carried forward. Set `referenceOutfit` to the
owner’s review outfit and tag extra anchor previews with `previewOnly`. Use `fit-checked` for states with verified
fit that await the batch verdict. Open the HTML locally to compare expressions at dialogue, phone, or native size
and inspect the mask at its recorded placement.

1. Review the new neutral bases and reuse the existing approved faces. Author only the required missing faces.
2. Preview the planned base/expression combinations. Compare Happy/Tender/Loving, Shy/Flustered and Sad/Worried
   wherever those expressions are used. Keep intensity character-specific.
3. Run the existing pixel and mask verifier: literal crops, straight alpha, continuous skin, opaque feature guards,
   unchanged pixels outside the mask and exact composition hashes. Keep broad automatic checks where inexpensive;
   they do not expand the owner's visual-review workload.
4. Record the owner's verdict against the exact base, face, mask, placement and state hashes. Put selected reviews
   in each base's `outputs`. A new base needs an approved non-neutral state for packing. Keep existing approved
   output rows without regenerating images or discarding approvals.
5. Check the selected manifest using the coverage command and the existing pixel verifier:

   ```powershell
   pnpm farm:expressions check --manifest content/uma-farm/roster/characters/orchard-runner/v002/manifest.json
   pnpm farm:expressions check --manifest content/uma-farm/roster/characters/orchard-runner/v002/manifest.json --approved
   ```

   `check` checks coverage and shared-face presence; `--approved` also checks declared approval for each planned
   review. Neither substitutes for hash/pixel verification or the owner's verdict.
6. Rebuild selected albums. Selectors show recorded states for that base; an absent expression must not appear as
   an approved neutral portrait with the wrong label. The runtime can still reuse shared layers when a scene
   requests them, with the game's documented fallbacks.

Review Neutral, Tender and Loving on the regular Spring base for household nights, and on Wedding for the
wedding night. Use the normal portrait fallback when a scene requests a face that has yet to be approved.

Derive the expected reviewed state count from the selected manifest and approval records. Read the numbered
portrait and illustration mappings back through the game, including replay, after releasing them through master data.

## Local cleanup

Keep one current entry point and one active selection per character/category. Mark historical briefs and completed
queues as history, linking the current manifest and publication receipt. Preserve approved art, native outputs,
raw edits, masks, exact prompts, hashes, decisions, recipes and receipts. Avoid moving linked source directories.
Scratch browser profiles and rebuildable caches may be removed after checking their targets and dependencies.
An inventory states what changed, what was retained and any unresolved integration work.
