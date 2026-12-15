# Farm facial-expression workflow

Use the checklist below for Farm portrait batches. It reflects the W112 story and standard portrait audit.
The game's [expression packet](https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/her-look.md#approved-expression-authoring-packet)
describes runtime expressions. Numbered portrait keys are in the household contract in `../uma-farm/docs/story-pack.md`.
When a scene changes, use its new cues to update the authoring requirements.

Use the current authoring scope below for the outfit keys and review counts. Playful Pajamas and Wedding Night
are historical Character Art bases. The first numbered looks now carry their story coverage for new characters.
Existing owner-approved expressions remain approved and available.
It does not prescribe clothing, hair, accessories, proportions, pose, expression strength or personality.
Use the owner's approved appearance and let the actual scene guide the acting. Additional expressions can be reviewed
when a scene needs their exact beat. Optional work already closed by the owner stays closed until reopened.

## Current numbered wardrobe

**PJM01, PJM02, PJM05, PJM09 and PJM10** are the five active pajama slots. Use these original IDs for new work and
for work resumed from older briefs. Each slot uses one bed-recline splash. The standing-near-window and seated-sofa
solo splashes belong to study history across the standard and Pajama Splash sets. The game keeps the bedside image up
through a solo night visit. The five Anniversary Night slots are AN01 through AN05.

## Start from the current selection

For a five-town batch, [resolve each actor by tier and franchise tag](farm-character-authoring.md). For an
imported actor, verify the approved Farm baseline through the [outside-character handoff](farm-character-authoring.md#outside-character-intake).
Use the actor's approved Farm outfit for expression work.

Read the private Farm `README.md` and `handoff.md`, then the character's `active-study.json`, exact approvals and
composition recipe. Earlier versioned studies, pair runners and review boards are history, rather than a work queue.
For a numbered wardrobe also read `categories/married-life-handoff.md` and the category's active selection.

Crop one Neutral base from approved full-body art for each selected outfit. Reuse an approved face layer when the
outfit binding, identity, head angle, hairline, jaw, skin tone and placement agree. One expression can have distinct
face layers for different outfits using `faces[].outfitScope`. Keep established dimensions, literal native portrait crops, continuous facial masks, opaque old/new
feature coverage and one integer face placement per outfit. No scaling or rotation during composition.

## Author the face layer from a tile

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
dialogue size and inspect the brow, fringe and mouth joins at native size.

## Plan the reviews

```powershell
# The ten standard looks. The plan prints JSON to stdout.
pnpm farm:expressions plan

# All 20 current look slots, including the numbered wardrobes.
pnpm farm:expressions plan --all-looks

# A new night-look batch, using the game's actual portrait keys. Quote commas in PowerShell.
pnpm farm:expressions plan --outfits 'pajamas-2,pajamas-5,wedding-anniversary-1'

# An existing character: add her audited scene exceptions and carry every declared approval forward.
pnpm farm:expressions plan --manifest content/authoring/character-universes/farm-life/characters/orchard-runner/v002/manifest.json --actor 9900001 --exceptions content/uma-farm/work/expression-requirements/w112-9527bd85.json

# Save a new private plan without overwriting an earlier one.
pnpm farm:expressions plan --all-looks --out content/authoring/review-plans/farm/v001/plan.json
```

Use the stable Farm story actor ID and the current selected standard portrait manifest in place of the invented
example. Obtain the versioned exceptions JSON with the art handoff and keep it under ignored `content/`.
Pass the same `--actor` and `--exceptions` options to `check --approved`. The command rejects actors missing
from the audit. An audited actor can have zero exceptions. For a new actor or unaudited scene, review its story cues
and pass the needed states with `--requirements`.

| Review scope | Count per outfit | Expression checklist |
|---|---:|---|
| Spring, Summer, Fall, Winter | 15 | Neutral, Happy, Laughing, Surprised, Thinking, Sad, Angry, Worried, Determined, Pouting, Shy, Tender, Flustered, Loving, Tearful Joy |
| Farm work | 12 | Neutral, Happy, Laughing, Surprised, Thinking, Sad, Worried, Determined, Shy, Tender, Loving, Tearful Joy |
| Garden party, Dinner, Swimsuit | 7 | Neutral, Happy, Laughing, Thinking, Shy, Tender, Loving |
| Kimono | 8 | Neutral, Happy, Laughing, Thinking, Shy, Tender, Loving, Tearful Joy |
| Wedding | 5 | Neutral, Happy, Tender, Loving, Tearful Joy |
| Pajamas 1 | 10 | Neutral, Happy, Laughing, Surprised, Thinking, Sad, Tender, Loving, Tearful Joy, Sleepy |
| Anniversary Night 1 | 6 | Neutral, Shy, Flustered, Tender, Loving, Sleepy |
| Pajamas 2, 5, 9 and 10 and Anniversary Night 2–5 | 3 | Neutral, Tender, Loving |

The ten standard looks need **106 reviews**, including ten Neutrals. The numbered wardrobe adds **40**, for **146
across 20 looks** before per-Uma requirements and existing approvals. Each count is an outfit/expression review.
Reuse can reduce the number of face layers to author.

### Keep, reuse or skip

- **Keep** every state in `minimumExpressions` and every exact approval in `declaredApproved`. Each `exceptions`
  row names the authored cue, the shipped face to preserve, the baseline fallback, the cue counts and the scene IDs.
  For `review: same-mood`, compare the shipped face and suggested fallback in those scenes before asking the owner
  to accept a substitute. On milestone beats, preserve the shipped acting.
- **Reuse** a face in `reusableFaceCandidates` when the approved Neutral, binding, position and finished pixels
  match the reviewed state. The planner prefers an outfit-scoped face and then an unscoped shared face.
  Resolve `ambiguousFaces` before packing. When the Neutral changes, review the resulting portrait against the new base.
- **Skip** new work listed in `skipForNewArt` after loading that Uma's audited requirements. Preserve source art
  and existing approvals. Author the remaining required states after checking compatible faces. As new dates
  are written, run the plan with their explicit scene needs before reusing the skip list.

The standard audit found zero use of Crying, Teasing, Smug, Embarrassed, Startled and Dreamy. It also found zero
use of Sad for Garden Party, Sad/Angry/Pouting/Sleepy for Wedding, and Sad/Angry for Swimsuit. These are the first
states to skip for new work. Keep the game's expression IDs and fallback behavior available for later scenes.
Planning reports manifest declarations. The saved-piece verifier and publication checks validate hashes and pixels.

Use `pajamas-1`, `pajamas-2`, `pajamas-5`, `pajamas-9`, `pajamas-10` and `wedding-anniversary-1` through
`wedding-anniversary-5` as the portrait base keys for new work. Birthday and anniversary dialogue share each formal
base. Record the portrait base key explicitly alongside the category asset ID.

Extend the character's existing complete portrait manifest with new numbered bases. Never publish a night-look-only
manifest in place of her full portrait family: a selected-character portrait upload replaces that character's family.
The planner still honors approvals in existing `pajamas-playful` and `wedding-night` rows. When a selected manifest
still uses `wedding-night`, Anniversary Night 1 uses the three-expression night-visit minimum.

For a scene needing more, supply a private JSON map using `--requirements <file>`. An invented example is
`{"orchard-visit":["happy","thinking"]}`. Expressions add to a standard outfit's minimum; an unfamiliar outfit
requires an explicit map. Record the actual scene, branch and reason in the character's private handoff. Retain
accepted expressions beyond the minimum. Do not reopen rejected optional work through a default map.

## Review and approve

Prepare each character’s required expressions as one review batch. Use the existing Dialogue Portraits viewer
for character and expression dropdowns, side-by-side comparison with the approved neutral, and a mask toggle.
Show the whole expression set and its review status together so the owner can approve the batch or flag specific
states for revision. Carry accepted states forward from prior reviews by their exact hashes.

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
   pnpm farm:expressions check --manifest content/authoring/character-universes/farm-life/characters/orchard-runner/v002/manifest.json
   pnpm farm:expressions check --manifest content/authoring/character-universes/farm-life/characters/orchard-runner/v002/manifest.json --approved
   ```

   Add the actor and exceptions options when checking an audited Uma. `check` checks composition coverage and
   compatible face bindings. `--approved` checks each planned review's declared approval. Verify hashes and pixels
   and record the owner's verdict as separate steps.
6. Rebuild selected albums. Selectors show recorded states for that base; an absent expression must not appear as
   an approved neutral portrait with the wrong label. The runtime can still reuse shared layers when a scene
   requests them, with the game's documented fallbacks.

For numbered night looks, review sitting in Neutral, the pajama bedside in Tender and the formal bedside in Loving,
then farewell and morning in Tender. Check solo, duo and Library replay at 844 × 390 and 667 × 375. The host wears
the formal look on a birthday/anniversary; a visiting spouse uses pajamas. Use the fifth visit to check Stay the night.
An authored beat can choose another approved expression. One look does not imply four new splash images.

Publish on the owner's instruction, using the [selected-character publishing runbook](farm-life-publishing.md).
Derive the expected reviewed state count from the selected manifest and approval records. Read the numbered
portrait and illustration mappings back through the game, including replay, after releasing them through master data.

## Local cleanup

Keep one current entry point and one active selection per character/category. Mark historical briefs and completed
queues as history, linking the current manifest and publication receipt. Preserve approved art, native outputs,
raw edits, masks, exact prompts, hashes, decisions, recipes and receipts. Avoid moving linked source directories.
Scratch browser profiles and rebuildable caches may be removed after checking their targets and dependencies.
An inventory states what changed, what was retained and any unresolved integration work.
