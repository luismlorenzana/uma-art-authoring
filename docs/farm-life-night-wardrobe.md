# Farm pajama authoring

The Farm wardrobe uses one shared pajama style, `VAR`, across boards and tiers. The ignored
[`style-library.json`](../content/uma-farm/work/pajamas/style-library.json) pins the garment and bedroom references.
Open **Pajamas · VAR** under **Outfit reworks** to see the shared reference images. Run
`pnpm farm:pajamas --check` before authoring to verify both reference PNGs and their approvals.

Use the wearer's own approved Spring base for identity, proportions, and palette. Use the shared pajama base
for the garment cut and construction. Author one standing pajama base and one matching splash per wearer.
Use the shared splash for the near-overhead camera, relaxed recline, and bedroom setup. When needed, prepare a
wearer-specific Loving fitting as a temporary expression reference in the splash study.

Save the standing candidate as `base-art/pajamas/<version>/candidate/pajamas.png` in the actor's album.
Record its prompt, sources, dimensions, SHA-256, and owner approval in that study. Select the exact approved
standing plate in the normal `fullBodyAssets` manifest with `id: "<actor-key>-pajamas"` and
`outfit: "pajamas"`. It appears in **Base Art → Date Outfits**.

Save the scene candidate as
`splash-art/pajamas-bedroom-recline/<version>/candidate/pajamas-bedroom-recline.png`. Use the same
`outfit: "pajamas"`, `scene: "pajamas-bedroom-recline"`, and `expression: "loving"`.
Record the approved standing plate's stable asset ID and exact SHA-256 along with the ordered expression and scene
references. Approve the splash PNG through its own study. Install it in the next normal `splash-art/vNNN/` manifest
with `id: "<actor-key>-pajamas-bedroom-recline"`, `sourceBaseId`, `sourceBaseSha256`, `sourceStudy`, and
its exact approval. Carry the other scenes into the new manifest and select that version in
`splash-art/active-study.json`. Verify the two files in the actor's **Base Art** and **Splash Art** sections.

The earlier paired studies under `pajama-studies/` retain their approved PNGs, prompts and reviews. Run
`pnpm farm:pajamas --install-approved` to preview importing their selected images into the standard manifests.
Add `--apply` to install those exact selections.

## Earlier night art

The four standard pajama and anniversary outfit and splash collections are archived locally under
`content/uma-farm/archive/work/retired-night-art/`. The original category names and studies are preserved.
The numbered pajama workshop variants are preserved in the workshop linked from the active style library.
Regular household and wedding-night story scenes use their existing Spring and Wedding art. See the
[Farm publishing workflow](farm-life-publishing.md) for publication.
