# Farm magical transformation bases

Every Farm character authors both magical transformation outfits. Each has its own Base Art slot and owner approval.
The two designs serve the combat outfit role in the Farm and Quest setting.

| Base Art | Display name and variant | Outfit key |
| --- | --- | --- |
| `BASE07` | Magical Girl · `VAR01` | `magical-transformation-var01` |
| `BASE08` | Magical Girl Awakened · `VAR02` | `magical-transformation-var02` |

The variant IDs apply to this outfit family. Use the [seasonal lineup](farm-seasonal-authoring.md) for seasonal assignments.
In the Local Art Gallery, open the wearer's Base Art and find both under **Combat**, alongside the **Seasonal Outfits**
and **Other Base Art** sections.

## Intake and authoring

1. Run `pnpm farm:transformation --check` to verify both source candidates and the exact approved artwork in
   `content/uma-farm/work/magical-transformation/approved-bases.json`.
2. Run `pnpm farm:transformation --queue --board <board> --tier <1-4>` for a ranked batch, then
   `pnpm farm:transformation --actor <actor-id> --board <board>` for the wearer. The queue assigns both bases
   to every listed character. Use the installed tier for owner-scoped DLC placements.
3. Start each full plate with the wearer's exact selected [True Spring base](farm-character-authoring.md#true-spring-base-standard)
   for identity, proportions, pose and palette. Read their authoring notes and color identity. Use the corresponding
   approved combat design as the construction reference and adapt its color placement to the wearer.
4. Draw the top, bottoms, boots and gloves as a coordinated set. Carry the same curved panel seams, binding widths and
   color placement through the whole outfit. Match the pinned V waist and curved leg openings in both bases. VAR01
   has compact shoulder and hip wings. VAR02 has a broad shoulder wing span and fuller hip wings. Keep both feet
   planted, the tail visible to the viewer's right, and the complete figure and wings inside the studio frame.
   Use full-finger satin gloves with the same fitted length on both variants. Match the reference's thin bound cuff
   just below the elbow, tapered side inset, curved piping, and small flat blossom embroidered on the back of the hand.
5. Save both full-body candidates, native dimensions, exact prompts, ordered reference pins and SHA-256 hashes in
   versioned ignored album content. Review both full plates together and check the fit, seams and wing attachments
   up close. Record a separate owner verdict for each exact PNG.

## Select the approved outfit

Add each approved PNG to the active character album's `fullBodyAssets` using its stable outfit key and asset ID.
Record the owner, date and exact image SHA-256 on the row's `approval`, and keep the source study and receipt.
Set `magicalTransformationStyle` with the assigned `variantId`, shared `patternSha256`, and the wearer's
Spring `fitSha256`. Reopen **Combat** and verify both selections against their receipts. For downstream art, use
the same wearer's exact approved plate for the outfit in scope. Publishing requires an explicit owner instruction.
