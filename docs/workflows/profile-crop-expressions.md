# Outfit portrait archive

[Face-relative Balanced emotes](face-emotes.md) are the facial expression authoring standard for Uma Farm, Uma Cyberpunk, and Uma Quest. An actor’s Facial Expressions album selects the approved emotes for that game.

Archived outfit portraits retain their original PNGs, versions and approval receipts under `dialogue-portraits/profile-crops/`. The original review links and the existing `profile-crops/index.json` preserve outfit-specific selections and their provenance.

## Pin the outfit geometry

`pnpm profile:frame` saves exact square pixels from the source image. Supply a content-relative approved `--base`, its `--sha256`, pixel coordinates `--left`, `--top`, and `--size`, and a fresh `--out` under `content/<game>/work/expressions/profile-frames/`. The output contains `frame.png` and `frame.json`, with the source hash and frame coordinates. For new facial expression frames, use the [Balanced crop rule](face-emotes.md#select-the-frame).

## Check reference coverage

Use the [approved emote reference library](face-emotes.md#acting-reference-library) for the 11 standard expressions. The earlier Spring portrait references and outfit studies remain available through their original review records.

## Prepare a splash reference

Use the exact approved full-body outfit for likeness and wardrobe, and the actor’s approved same-game emote for the facial expression. Pin both exact PNGs with the scene reference in the splash study. An existing approved outfit portrait can inform a scene when its wardrobe, pose and acting match the brief. Draw the expression in the finished scene and record the splash approval separately.

## Select an approved crop

Register the owner’s exact emote selection through [the emote index](face-emotes.md#activate-an-approved-set). Archived profile-crop selections retain their original records.
