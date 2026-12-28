## An item wire can anchor to a live announcement instead of its source
- where: apps/playground/src/blits/anchor.ts:58 (findsOnly)
- scenario: Wire a top-level voice called beat, ending at 3000 ms, to a sibling's start by dragging from its end port. Before the source ends, use Events → announce now to announce beat at 1000 ms. The generated name-only query uses last, so the newer announcement can start the sibling at 1000 ms instead of following the source's end at 3000 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: item query uniqueness ignores host announcements
- confidence: sure

## Anchor presets offer voices that failed to cue as their targets
- where: apps/playground/src/blits/anchor.ts:255 (waitableOf)
- scenario: With two sibling voices, leave the first voice's patch expression syntactically invalid and edit the second voice. The anchor menu still offers “start after it ends” and inserts the failed voice's name. The engine has no cue by that name, so the second voice stays pending. The unavailable source should be omitted and the preset disabled if no other voice can answer.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: preset source selection includes uncued voices
- confidence: sure

## The first-voice-by-tag preset can start from a host announcement
- where: apps/playground/src/blits/anchor.ts:393 (PLACEMENTS)
- scenario: Give a finite voice the lead tag and author an announcement with the lead tag at a different time. On a top-level sibling, insert “start after the first voice tagged lead.” The announcement is entered before the voice cues and wins the first resolver. The preset starts at the announcement timestamp instead of after the tagged voice ends.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: tag-only query includes announcements
- confidence: sure

## An uncued voice can veto a blend that preserves a custom-mark anchor
- where: apps/playground/src/blits/anchor.ts:132 (losesAnchor)
- scenario: Put a prospective blend lead with a peak mark first, a voice tagged lead with an invalid patch expression and no peak second, and another prospective blend member tagged lead with a peak mark third. Give a fourth voice a start anchor on peak of the default last lead-tagged cue. Blending would move the third voice next to the first while preserving its peak, and the invalid voice would still have no cue. The activation check instead treats the invalid voice as the new last answer and disables blending.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts, apps/playground/src/app/BlendField.tsx
- size: design
- cause: anchor-target guard ranks authored items that never cue
- confidence: sure

## A wire to the only authored announcement can switch to a later live announcement
- where: apps/playground/src/blits/wire.ts:86 (queryForMark)
- scenario: Author a beat at 3000 ms and drag its mark node to a voice's start. With no item named beat, the wire creates a default last query even though first can select the authored occurrence. Before 3000 ms, use Events → announce now to announce beat at 1000 ms. The newer announcement takes over the query, so the voice can start at 1000 ms instead of at the occurrence selected in the diagram.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: last-resolver shortcut precedes the stable first-occurrence case
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/blend.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts
<!-- done: 5 findings, files read: 4 -->
