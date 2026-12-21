# Face emotes

Face-relative Balanced is the facial expression authoring standard for Uma Farm, Uma Cyberpunk, and Uma Quest. Author one square emote per character, game, and expression. The current outfit remains its own Base Art selection. Use a separate emote variant when the brief calls for a face covering or another visible change to the face.

## Select the frame

1. Follow [Ranker intake](authoring.md#verify-the-ranker-placement). Resolve the character’s exact approved Spring Base Art in the target game (Base Art 01 in Cyberpunk) and verify its SHA-256 against the outfit approval. For a role or original cast with its own designated identity baseline, use that approved plate and the album’s registered actor ID.
2. In the [Spring roster crop plan](../../content/uma-quest/work/expressions/emote-roster-review/v001/manifest.json), find the actor by game and stable Ranker ID. Use `crops.balanced` when the source file and digest match. For a new or changed plate, confirm the detected face box against the actual eyes, brows and chin. The Balanced square is `round(1.38 × max(face width, face height))` pixels per side. Center it horizontally on the face box and vertically 37% down from the top of that box. Round its top and left coordinates and keep the square within the source image. Review any corrected coordinates at emote size before using them.
3. Use `pnpm profile:frame` with the content-relative `--base`, approved `--sha256`, integer `--left`, `--top`, `--size` and a fresh content-relative `--out` under `<game>/work/expressions/profile-frames/<actor-id>/emote/vNNN/`. The command saves the exact source pixels and records the source hash and coordinates in `frame.json`. Pin those files in the emote study. Reuse that one frame across the entire set so the eye line, head scale and chin placement stay consistent.

## Render and review

The standard set is **Neutral, Happy, Worried, Pouting, Tender, Flustered, Loving, Determined, Angry, Relieved, and Thinking**. Neutral keeps a slight closed-mouth smile.

1. Render each emote as a complete square ImageGen PNG. Give ImageGen the literal Balanced frame for the character’s likeness and framing in every render, and the exact same-game approved reference for the full facial expression. Resolve it from the [acting reference library](#acting-reference-library). The Base Art frame supplies the crop edges, visible hair and proportions. Match the acting image’s brows, gaze, eyelids, cheeks and mouth inside that frame.
2. Review the whole set beside its pinned frame at 64 and 96 px. Check eye position, chin clearance, face scale and identifying hair or ornaments when switching expressions. Compare close pairs such as Tender and Loving at both sizes. Rework a drifted crop against the pinned frame before selection.
3. Save image, exact prompt and input SHA-256 values under `content/<game>/roster/actors/<actor-id>/dialogue-portraits/emotes/vNNN/` with the expression key as the PNG filename. Keep the candidate reviewer and its versioned manifest under `content/<game>/work/`. Record owner approval of each exact PNG before an emote enters an active selection or game delivery. Approve the generated emote separately from its crop-frame receipt.

## Activate an approved set

Verify the approved PNG bytes against the review manifest and update `dialogue-portraits/emotes/index.json` in the actor’s album. Each approved expression records its exact render version and owner receipt. Keep the Balanced frame and the review record with the set. The local **Facial Expressions** tab loads verified square PNGs in the standard expression order. Open it after approval and confirm the displayed selection against the reviewer.

```json
{
  "schemaVersion": 1,
  "kind": "face-emotes",
  "actorId": "example-actor",
  "emotes": {
    "neutral": {
      "version": "v001",
      "approval": {
        "status": "approved",
        "by": "owner",
        "on": "2026-01-15",
        "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
      }
    }
  }
}
```

## Acting reference library

Open the [shared authoring index](../../content/uma-farm/work/expressions/authoring-reference.json), follow `matchedEmoteReview.manifest`, and select the approved expression from `states` in the target game’s `gameSets` entry. The library covers the 11 standard expressions in all three games. Use each approved emote’s complete acting, including its exact mouth and eye shapes. Pin the same-game reference PNG and approval digest in the new study.

Keep shared acting PNGs in `content/<game>/work/expressions/acting-references/<actor-id>/emote/vNNN/`. A crop selected for both the character and the shared reference library uses its existing actor file and one byte-identical work copy. Record the source file and exact approval digest in the shared manifest.

For a scene, use the selected Base Art outfit for wardrobe and the active emote for facial acting. The [outfit portrait archive](profile-crop-expressions.md) keeps earlier approved studies and their links available.
