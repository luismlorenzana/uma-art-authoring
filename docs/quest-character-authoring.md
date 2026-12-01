# Quest character authoring

Quest's ranked album lanes are **Umas**, **Humans**, **Elves**, **Tieflings**, and **Aasimar**. Each ranked group
has one member from each lane. The current album index supplies the race, tier, spot, and reciprocal cast links.
Existing character, boss, and lieutenant IDs and URLs remain valid.

## Prepare the local cast

Use `pnpm ranker:albums --check` to validate the current ranked album index. It also checks that the installed
album layout matches the finalized Ranker plan. The index keeps the original folders when a character moves lanes.

The original Quest bootstrap carries over the legacy Cyberpunk groups and pins the approved crew pilots and
combat-station bases. `quest:cast` validates those source PNGs and retains the current race for indexed lieutenants.

```text
pnpm quest:cast --dry-run
pnpm quest:cast
pnpm quest:cast --check
```

`UMA_ART_CONTENT` or `UNIVERSES_DIR` select the existing ignored Art content; `UMA_PLATFORM_ROOT` or
`UMA_CONTENT_DIR` select the local Platform Ranker mirror. `--source` can select another normal source universe
with the same approved pilot/base and cast contracts. The default is Cyberpunk.

To refresh existing ranked Quest albums after more approved Cyberpunk bases are available, run
`pnpm quest:cast --sync-bases --dry-run` and then `pnpm quest:cast --sync-bases`. This matches technical identities,
links the approved crew pilot or combat-station base in place, and keeps the former reference in the
character record. Missing approvals remain pending. Use `pnpm quest:cast --sync-bases --check` after syncing.

Preparation creates metadata and three starter album sections, Character Art, Facial Expressions and Splash Art.
It does not draw, resize, copy, move, approve or publish images. Every starting base is referenced in place within
the normal authoring library. Source revisions are pinned; a changed source fails rather than silently replacing
an established Quest reference. Missing or damaged source bases stop the preparation before files are written.

## Private file layout

All real names, identities, mappings, source links and new art remain in ignored `content/`:

- `high-fantasy/cast/ranker-albums.json`: the current lanes, tier slots, character folders, and related cast links.
- `high-fantasy/cast/roster.json` and `cast/relationships.json`: the original bootstrap roster and groups.
- `high-fantasy/characters/<key>/`: Uma records, base references and studies.
- `high-fantasy/enemies/cast/tier-<n>/<NN>-<uma>/<human>/`: Human records and studies.
- `high-fantasy/enemies/lieutenants/cast/tier-<n>/<NN>-<uma>/<lieutenant>/`: records and studies for all three lieutenant races.
  Use the current index to resolve the folder and group. The folder name and older pairing fields follow the original bootstrap.

A pinned `character.json` carries its `authoringBase` identity/hash and primary `art` reference. Some new ranked
characters have a checksummed Ranker starter and are awaiting an approved authoring base. Check this status before
drawing. Fresh studies start at `v001` with empty art and approval records.

## Use the locked character authoring standard

Start at the locked standard links in the ignored Quest `README.md`. The `authoring-standard/active-standard.json`
pointer selects the versioned manifest. Verify its SHA-256 and follow the pinned intake, wardrobe and line
procedures. The manifest pins the approved neutral villager plates and the exact Graduate, Master and Queen
exemplars for the mage, knight, woodland ranger, spellblade and cleric lines, including each look's approval and
album entry. Follow the race and class procedures linked from the active reference board.

The same standard pins the approved Facial Expressions set for the five race exemplars across Villager,
Graduate, Master and Queen. Use its expression procedure and exact study links when reviewing a new character.
The exemplar portraits guide the acting. The target's own approved Quest outfit supplies the face, framing and color.

Resolve the target character's own approved normal source from `character.json`. Use it for identity while
establishing the target's Quest neutral plate. Start new tiers and full re-authors from the target's approved
neutral plate for pose, framing and color. Use the appropriate pinned outfit for garment construction. Follow the
target's recorded class direction and retain the target's own identity and palette.

Save the native PNG, exact prompt, ordered reference roles and hashes, output hash and dimensions, and a
versioned `fullBodyAssets` entry. `active-study.json` selects the neutral base. After exact-image approval, register
wardrobe looks in the normal approved index for the role.

| Role | Index within the Quest universe |
| --- | --- |
| Uma | `approved/manifest.json` |
| Human | `enemies/approved/manifest.json` |
| Elf, Tiefling or Aasimar | `enemies/lieutenants/approved/manifest.json` |

Record the source version, asset ID and image. Use a byte-identical versioned PNG in the relevant approved
directory. Preserve the stable look ID on replacement, keep earlier study records, and verify the exact approved
image in Character Art.

## Woodland elf authoring

1. Resolve the Elf and its existing folder through the ranked album index. Verify its pinned normal source.
   Use the shared villager cut and neutral studio. Translate the approved source's main, secondary and accent
   colors into fantasy cloth, leather and metal. Use leaf shapes, stitching and fastenings to convey the ranger
   class. Keep weapons and equipment out of these outfit plates.
2. Check the neutral fitting against the locked Elf and the Uma and Human plates at equal native scale. Compare
   pupil height, eyelid width and opening, eye spacing, head and neck proportions, ear clearance and boot soles.
   Preserve the Elf's face geometry, iris color and inherited markings or highlights. When an owner requests a fit
   correction, compare a close crop with the pinned identity source and measure the changed feature before and
   after. Keep local eyelid or garment edits confined to the requested area.
3. Build Graduate, Master and Queen outfits from the target's own approved neutral plate. Use the matching ranger
   garment for cut and woodland details. Check its scale alongside the approved mage and knight outfits at the
   same tier. Record garment edges and hems in native pixels where a fit change matters. Compare the face, hair
   and unobstructed studio gray against the neutral plate to catch cumulative color drift.
4. At Queen tier, check the cape's shoulder fastenings, hem and continuous rear panel, including where it appears
   between the legs. Keep arms and hands in front, and fit the tiara to the hair and ears. If a color collides with
   a peer or obscures the silhouette, use an existing secondary accent from the wearer for a targeted override.
   Record its source, the affected pieces and the before-and-after comparison. Review cape and tiara changes
   independently so the owner can approve either detail on the exact final image.

## Tiefling spellblade authoring

1. Resolve the Tiefling through the ranked album index and verify the pinned normal identity source. Workshop
   horns in matching front and three-quarter views. Fit the selected horns to the scalp and hair on the neutral
   villager plate. Compare head size and horn clearance with the approved Uma. Fit a single tail that reads as
   one continuous shape from its garment exit to its tip, with clear space around hair, hands and legs.
2. Match the shared neutral studio and villager pose, and translate the wearer's own source palette into cloth
   and leather. Check pupil height, eye spacing, lid width and opening separately at equal native scale. Inspect
   bright cheek marks against the pinned source and the approved neutral before changing them. Use a consistent
   base complexion, diffuse shading and the owner's approved face treatment.
3. Build each tier from the approved neutral using fitted dueling leathers, angular lapels and coordinated rune
   stitch. Review the width and depth of the neckline separately when fitting it. Use a faceted waist opening,
   high-cut hips and independent thigh-highs for Master tier. Match the lower centerpiece to the other Master
   designs by checking its placement at the point of the cutout. Carry that jewel and motif to the Queen tier.
4. Fit the Queen diadem to the hair between the horn roots. Use a wearer-specific cape accent and document its
   source. Compare all Queen outfits at equal scale to check the hem, garters, and arm and tail layering. Keep
   the sheer back panel continuous between the legs and the tail clearly visible in front. Follow the exact-image
   approval and album registration steps above.

## Aasimar cleric authoring

1. Resolve the Aasimar through the ranked album index and verify the pinned normal source. Apply the shared
   villager cut and neutral studio. Translate the wearer's own palette into cloth, leather and metal accents.
   The Aasimar silhouette is wingless and tail-free, with a compact floating halo and a pale four-point star
   inset in each dark round pupil. Preserve the wearer's iris color, eye geometry, hair, and approved features.
2. Compare the neutral plate with the approved lineup at native scale. Check pupil height and spacing, lid
   width and opening, the chin-to-collarbone distance, halo clearance and boot soles. Use equal-scale eye
   crops after each outfit revision to confirm that all four points and the dark pupil rim are present. Correct
   any softened pupil stars in a local pass and verify the fit and palette again.
3. Build each tier from the wearer's own approved neutral. Use mage-weight woven fabrics and soft boots for
   the healing and restoration class. Carry the split stole and the emblem of a star cupped by two arcs
   into the Graduate wrap and short layered skirt. Compare neckline depth, sash and hem independently, and
   match cuff heights to the same-tier lineup.
4. Build the Master tier as a fitted one-piece with draped sleeves, a diamond waist opening, independent
   thigh-highs and one centered jewel in a star-shaped setting at the lower tip of the opening. Keep the
   finishing trim on the hip tabs simple. Carry the single waist ornament into the Queen's fitted two-piece.
5. Fit the Queen's tiara against the hair, with a visible gap to the floating halo. Choose and record a
   translucent cape color from the wearer's palette. At equal scale, check shoulder fastenings, hem and garter
   placement. Verify that the cape runs continuously behind both arms and legs, with fabric visible through
   the gap between the thighs. Use the pinned Aasimar procedure for the worked fitting and exact approved
   images, then register each newly approved image in the normal Character Art index.

## Review and delivery

Open [Quest](http://127.0.0.1:4323/gallery/high-fantasy), then the target's race or role. The combined
`/lieutenants` view keeps the existing direct links. Lists use the starting base until Quest art is authored.
Use related-cast links to move around a ranked group.

The source's approval establishes the starting reference only. A newly drawn Quest outfit, expression or splash
still needs its own exact-image owner review and approval. Keep fresh revisions in new versions and retain hashes
and normal authoring records. Do not mark a Cyberpunk reference as approved Quest artwork or put it in an approved
Quest manifest merely to fill the gallery.

This bootstrap changes the local authoring gallery and private preparation only. It does not publish art, update
Platform's gallery, change a Ranker assignment, modify game releases or author story content. Owner-private variants
and their prompts remain off-limits under `AGENTS.md` and `CLAUDE.md`; they must never be used as starting references.

Commit generic tooling, documentation and invented fixtures only. No real cast identity, image, relationship file,
prompt or approval record belongs in git.

## Additional album workspaces

Run `pnpm quest:albums` to prepare Facial Expressions, Splash Art and Character Sprites across the Quest cast.
These sections use approved Quest outfit bases, with pending inputs for unauthored actors. Read the
[Quest album workflow](quest-art-albums.md#facial-expressions) for expression authoring, outfit fit and album activation.
