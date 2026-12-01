# Farm character authoring

Open the actor in [Farm Character Art](http://127.0.0.1:4323/character-art/uma-farm). Resolve the existing actor ID
and folder through the role's ranker index. Keep art, character records, prompts, and approvals under ignored
`content/`. Follow the repository's owner-private boundary for every reference and review.

## Choose the base workflow

- **Uma** follows the current Farm `README.md`, `handoff.md`, and `approved/style-guide.md` under the Farm universe.
  Use the established identity, horse ears, tail, ornaments, proportions, and approved selections for the direct
  Farm translation. Continue using the regular Uma cast, manifests, and approval records.
- **Human, Elf, Devil, and Angel** use the outside-character intake below when the actor has no approved Farm
  baseline. The lane identifies the source cast. Keep the actor's lane, ID, folder, and rank when designing the
  Farm Uma version. The shared Farm art workflow starts as soon as the exact baseline is approved.

## Outside-character intake

### Locked Farm Spring references

Read `approved/farm-spring-reference-set.json` under the ignored Farm universe root. Its paths are relative to that
root. Resolve the normal files in place and verify their dimensions and SHA-256 against the set. Record the exact
paths, hashes, and roles in the study. If a reference is unavailable or changes, flag the gap and identify any
substitute in the study before using it. Keep the recorded approved reference stable when an actor's active version
changes. Update the set when the owner selects a new reference.

| Reference role | What to use |
| --- | --- |
| Farm eye construction | Use the approved eye shape and iris exposure as the model for drawing imported eyes. Compare a close crop as well as the full plate. |
| Farm studio and materials | Match pose, figure scale, soft linework, warm light, and the scale and materials of everyday Farm ornaments. |
| Approved outside-character Spring translation | Compare full-body placement, fringe, ear roots, and accessory fit with a finished translation. |
| Approved Elf Spring translation | Compare the tapered equine ears, botanical or fabric ornament, re-authored eyes, and the separation of long hair from the tail. |

### Design and review the baseline

1. **Identify the source traits.** Read the actor's brief, `character.json`, and `farm-authoring-inputs.json` where
   available. Resolve the original full-body reference and the approved Cyberpunk pilot or combat-station plate
   in place. Check the recorded digests. Identify face shape, eyes, hair, colors, silhouette, markings, and
   signature ornaments. Keep the source roles and any missing references explicit in the study record.
2. **Translate the silhouette and design the Spring plate.** Use the actor's own references for identity and the
   locked Farm references for eye construction, anatomy, scale, materials, and finish. Give each input an explicit
   role in the prompt. If a Cyberpunk plate keeps pulling the render toward its eye or ornament geometry, describe
   the actor's identity cues in the prompt and use the approved Farm plates and eye crop as visual inputs.

   - **Eyes.** Draw the openings anew in the Farm style. Use the eye reference for the upper-lid arch, tapered
     lashes, lower-lid curve, and amount of visible iris. Preserve the actor's iris color, pupil placement, gaze,
     and characteristic expression. A new opening can expose or redraw more of the iris around the same pupil.
     Use a fresh full render when the imported geometry is still dictating the result. A close crop of the Farm
     eye reference can make the intended construction clear. Use a single soft center mark or shadow for the nose.
   - **Ears and accessories.** Fit two naturally rooted, tapered horse ears and cover the side-ear areas with hair.
     Carry source colors, placement, or motifs into materials already seen on approved Farm characters. A fabric
     ribbon, flower, or hairpin can express the cue from a mechanical clip or larger headpiece. Fit the ornament
     near the ear root and leave the ear tip and cup readable.
   - **Tail.** Root one continuous horsehair tail at the posterior midline of the pelvis. Let the garment cover
     the attachment naturally in a frontal pose. Show a single arc emerging from behind the skirt or trousers,
     with clear separation from long hair, hands, and footwear.

   | Source lane | Details to translate |
   | --- | --- |
   | Human | Keep the face and hair identity. Carry the characteristic ornament cue into the Farm palette and materials. |
   | Elf | Echo the pointed silhouette in the tapered horse ears and carry over recognizable hair, palette, or botanical details. |
   | Devil | Carry over distinctive horn or tail motifs through hardware, embroidery, or other clothing details within the Farm Uma silhouette. |
   | Angel | Carry over halo, feather, or light motifs through ornament shape, fabrics, or trim within the Farm Uma silhouette. |

   Use the Farm studio standard for the baseline. Draw an adult front-facing figure with level shoulders and
   hips, relaxed visible hands, a warm ivory ground, soft daylight, a faint contact shadow, and full ear-to-sole
   framing at 1086 × 1448. Use the approved plates for relative head size, pupil line, accessory clearance, and
   sole line. The outfit cut, fabrics, stitching, accessory construction, hair arrangement, and visible tail
   sweep can respond to the character. Record striking departures from the reference lineup for owner review.
3. **Review and pin the exact image.** Compare the full figure with the approved plates at equal native scale.
   Check head size, position of the ears and pupils in the frame, hand placement, tail emergence, and sole line.
   Compare equal-scale eye crops of the source or earlier draft, the proposed plate, and the locked Farm eye
   reference. Look for a visible change in the lid construction where the source eyes need adaptation, then
   check iris color, pupil alignment and spacing, and expression. Iris height and pupil coordinates can make the
   comparison precise. Use them as observations for that actor and reference, with room for character variation.
   Confirm the single soft nose mark, accessory clearance, and readable separation of hair, tail, and hands.

   Use an unused `vNNN/candidate/` for each kept draft. Save the native PNG, exact prompt, ordered reference paths
   and hashes, dimensions, and output SHA-256. Keep raw generation and composition records for a localized
   retouch. Show drafts and reference comparisons in local review files.
4. **Select the baseline after owner approval.** Put the exact PNG in the version's `fullBodyAssets` with
   `baseline: true`, its `unitId`, stable asset ID, `outfit: "spring"`, relative image path, dimensions, and SHA-256.
   Record `ownerApproved: true` on the asset and bind `approval.status: "approved"`, `approval.by: "owner"`,
   `approval.on`, and `approval.sha256` to the exact owner's verdict. Select the version with `active-study.json`
   and `ownerApproved: true`. Keep intake references and earlier studies on disk for provenance. Base Art displays
   the approved image in place of the intake references, and downstream tabs link to that checksum-verified PNG.

Confirm the handoff for one actor with `pnpm farm:sections --baseline <human|elf|devil|angel> <actor-id>`.
This reads the current selection and reports its path, version, dimensions, and SHA-256 when approved. It reports
awaiting approval for an unselected base, and errors when a selected baseline has an invalid approval or changed
bytes. Resolve that state before starting a downstream pass. Carry the approved baseline entry forward when
selecting a later wardrobe manifest, so its stable ID and exact PNG stay available.

## Shared Farm art after the base

Use the same authoring and exact-image approval workflow as the regular Uma cast. The actor's approved Farm
baseline supplies the face, re-authored eyes, body, ears, tail, ornaments, scale, and Farm palette. Use the exact approved outfit
as the starting image when the expression, scene, or sprite calls for it. Keep each approved downstream asset
in its normal section and separate its verdict from the base approval.

| Pass | Standard workflow |
| --- | --- |
| Outfits | Use the established Farm Spring base and outfit keys. Record the exact identity and garment references. Use the [numbered night wardrobe workflow](farm-life-night-wardrobe.md) for those categories. |
| Expressions | Use the [Farm expression workflow](farm-life-expressions.md) and the approved full-body image for the exact outfit. |
| Splash Art | Use the approved outfit and expression for the scene. Follow the scene's normal Farm art packet and review process. |
| Sprites | Follow the [Farm Character Sprites workflow](farm-character-sprites.md) using the approved Farm design and the requested outfit. |

Use the translated actor's own folder for Base Art, `dialogue-portraits/`, and `splash-art/`. Solo category
studies use `categories/<category>/characters/<actor-id>/` under the album's existing role root (`enemies/`
for Human, `enemies/lieutenants/` for Elf, Devil, and Angel). Keep source-lane authoring local. Game bindings
and publishing follow their own owner request.
