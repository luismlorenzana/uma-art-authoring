# Farm swimsuit authoring

**VAR04 is the official Farm swimsuit design for every character.** Use the same approved silver-ring halter and
high-cut bottom across UMA, GEN, HSR, WUWA, and ZZZ, regardless of slot or tier. Each wearer’s approved Spring plate
supplies her likeness and palette. The outfit key stays `swimsuit`.

The [Swimsuit reviewer](http://127.0.0.1:4323/character-art/uma-farm/outfit-reviews/swimsuit) shows the official full-size
reference on all five tabs. Each Farm character’s Base Art page links to that same reference. The exact approved PNG
and the shared `UMAVAR02` fit plate are pinned by path, size and SHA-256 in the ignored local register
`content/uma-farm/work/swimsuit/style-reference.json`. Review batches can change while the approved reference stays pinned.

## Resolve the inputs

```powershell
pnpm farm:swimsuit --check
pnpm farm:swimsuit --queue --board gen --tier 1
pnpm farm:swimsuit --actor <actor-id> --board <board>
```

`--check` verifies the donor’s exact-image owner approval, the pattern and fit PNGs, and the installed roster count.
Use `--queue` with `--tier 1` through `--tier 4` for official placements and their VAR04 assignment. The unfiltered
queue can include DLC placements. The actor lookup returns the approved Spring selection, the exact swimsuit and fit references,
and the current album swimsuit for comparison. Finish the [Farm Spring approval workflow](farm-character-authoring.md)
for any wearer with a pending Spring base before rendering her swimsuit.

## Author and review the full-body plate

1. Use the wearer’s own **approved Spring plate** for head scale, face, eyes, hair, ears, tail, ornaments and character
   palette. Use the **approved VAR04 PNG** for garment construction and coverage. Use **UMAVAR02** for shared body scale,
   bust, shoulders, legs and relaxed stance. Label the three reference roles in the generation prompt.
2. Match the low halter neckline, compact gathered cups, single open silver center ring, narrow underbust seam, fine
   halter cords, high-cut V-front bottom and slim hip straps. Retain the fabric coverage and ring scale of the approved
   design. Translate the main fabric and strap colors to the wearer’s Spring palette. Keep the close fit of opaque
   swim knit and coordinate simple flat sandals.
3. Compare full ear-to-sole plates at the same scale. Check head size against the wearer’s Spring base and torso and
   leg scale against the fit plate. Look at the arm spacing, shoulders, stance and neck depth side by side. Use a fresh
   Spring-based render if an earlier pass has distorted the pose or figure. Record the native PNG dimensions,
   SHA-256, exact prompt, and input roles, paths and hashes in the ignored study.
4. Save the study in a new version under `content/uma-farm/roster/outfit-reviews/swimsuit/`. Use the existing
   `candidate/manifest.json` schema with `variantId: "VAR04"`, the wearer’s board and Ranker ID, and the pinned donor’s
   board, actor ID and PNG as the `pattern` reference. Keep the approved image and fit digest in the study provenance.
   Use the current album swimsuit as the comparison, or the approved Spring plate with `currentOutfit: "spring"`.
   Update only the target board’s version in `active-review.json` and check that its PNGs appear on the local reviewer.

The official pattern approval covers the reference design. Review each wearer’s exact candidate separately through
the existing album approval workflow. The earlier UMA designs remain visible as approved studies in the reviewer’s
history. The GEN pilot provides examples of applying VAR04 to other palettes.

For dialogue portraits and beach splash art, use the wearer’s own approved `swimsuit` album PNG and matching expression
portrait. Follow the [Farm expression workflow](farm-life-expressions.md) and the
[Farm splash handoff](farm-character-authoring.md#shared-farm-art-after-the-base).

The legacy `prepare-beach` command reads its exact prompt and scene spec from
`content/uma-farm/work/swimsuit/beach-spec.json`. Keep that file with local authoring content.

## Swimsuit Waterline Recline splash

Waterline Recline is the roster-paired splash for Swimsuit Base Art. The base file is `swimsuit.png`, the splash
file is `swimsuit-waterline-recline.png`, and both use `outfit: "swimsuit"`. Use `sceneId: "swimsuit-waterline-recline"`
and `expression: "tender"` in each review. Retain the keys across boards, tiers, and revisions.

```powershell
pnpm farm:swimsuit --splash-queue --board uma --tier 1
pnpm farm:swimsuit --splash --actor <actor-id> --board <board>
```

The queue returns the ordered placements and the [composition lock](../content/uma-farm/work/swimsuit/waterline-recline-splash.json),
including the PNG hash and exact owner approval. The actor lookup also resolves the wearer's approved album PNG
and verifies its digest against that wearer's selection. Resolve any missing swimsuit approval before authoring the splash.

1. Start each rendition fresh with three inputs in this order. Use the exact approved swimsuit plate for the wearer's
   likeness, body scale, soft shading, palette, and VAR04 cut, cords, and silver center ring. Use the matched Tender
   portrait for the eyes and mouth. Use the locked splash for pose, framing, beach lighting, and atmosphere. If the
   portrait's source hash differs from the wardrobe selection, [fit Tender to the current plate](farm-life-expressions.md#prepare-splash-references)
   and use the verified result as a working reference. Review the finished splash with the owner.
2. Frame the full figure in a landscape shot looking inland from just above the shallows. Keep the head level and
   square to the lens, with both eyes looking into it. Recline the figure against the sloped beach with relaxed shoulders
   and arms, naturally bent knees, and both bare feet resting on the sand and pointing straight forward. Place one tail
   behind the hip and let it follow the sand, visibly separate from the hair and hands. Use wet sand and receding foam
   in the foreground with dunes and beach vegetation behind the figure.
3. Inspect the whole silhouette, then compare the face at native size with the Tender reference. Check eyelids and
   mouth, head angle, shared pupil target, swimsuit construction, figure scale, relaxed anatomy, foot angles, and tail
   separation. Preserve the first input's wearer-specific features and garment colors in the new scene's light.
4. Save the exact native PNG in the next unused `splash-art/swimsuit-waterline-recline/vNNN/candidate/` folder in the
   wearer's album. Record dimensions, SHA-256, exact prompt, ordered source roles and hashes, and gaze in the local study.
   Link the versioned candidate and its inputs in the local splash review. For a tier batch, list every ranked wearer
   with her individual status and link. Carry a wearer with an already approved Waterline Recline PNG forward by its
   exact album hash. Each new candidate needs its own owner approval before selection in Splash Art. Preserve the
   approved composition pin and the source review record when making later wearer selections.
5. After approval, copy the exact reviewed PNG into the next album `splash-art/vNNN/` and carry the other approved
   scenes forward in that version's `manifest.json`. Use the stable asset ID `<actor-slug>-swimsuit-waterline-recline`
   and set `scene`, `outfit`, `expression`, `ownerApproved`, `sourceStudy`, and the exact owner approval digest on the
   new entry. Set `splash-art/active-study.json` to that version and verify the new scene in the wearer's Splash Art tab.
