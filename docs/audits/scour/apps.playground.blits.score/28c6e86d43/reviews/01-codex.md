## Score links can point at voices that failed compilation
- where: apps/playground/src/blits/score.ts:162 (joinedLinks)
- scenario: Give two voices the tag `intro`, make one voice's patch expression fail compilation, and anchor another voice with `{ with: { tag: 'intro' } }`. The score draws links to both rows even though only the compiled voice can answer. The direct name path at score.ts:135 also links to a failed first match when a valid voice with the same name successfully cues and answers the anchor.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: dependency graph ignores the build's failed cues
- confidence: sure

## A backward voice hatches the wrong freeze at its exit
- where: apps/playground/src/blits/clip.ts:158 (clipOf)
- scenario: Cue a one-pass keys voice at a positive score time with rate -1 and freeze after. It runs out at its first key, where the engine checks freeze before and lets it leave. The score instead paints an after hatch from its exit to the end of the score. With freeze before, it omits the hatch at the exit where the first key is held.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: local freeze edges treated as chronological edges
- confidence: sure

## An anchored instant is drawn as a voice shed by a span
- where: apps/playground/src/blits/clip.ts:242 (placeFrom)
- scenario: Cue a top-level 400 ms keys voice at 100 ms with an end anchor at 100 ms and no fades. Its placed start and end are both 100 ms, but the score marks it skipped and replays its full 400 ms natural length. The voice should show the anchored instant.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: coincident marks mistaken for a span skip
- confidence: sure

## A fitted subgroup's score uses a seek that its parent fit reset
- where: apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)
- scenario: Put a span with a 500 ms budget and a saved 100 ms seek directly under another span that fits it as a pending child. The engine sets the fitted child's elapsed time at its start to zero, but its header puts the budget 100 local ms early and shifts its hit notches by the same amount.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: subgroup headers use the saved seek after fitting
- confidence: sure

## A group's hit notches can continue after an enclosing group ends
- where: apps/playground/src/blits/scoreHeaders.ts:45 (headerOf)
- scenario: End an outer owner at 300 ms, with an inner owner that has an open-ended child and a hit at 500 ms. The inner owner's header has no own end and still draws the notch at 500 ms. The engine releases the inner owner with the outer one, so the score should stop its header and hits at the enclosing end.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: ancestor cuts are applied only to voice clips
- confidence: likely

## A nested reverse clock collapses its child's visible passes
- where: apps/playground/src/blits/score.ts:122 (clipsOf)
- scenario: Start an outer owner at 100 ms with rate -1 and seek 600 ms. Give its forward inner owner a start of 200 local ms and the inner owner's forward child a start of 100 local ms and a 200 ms pass. The engine's inner clock takes the child through its pass from 200 to 400 score ms. The inner owner's start mark is at 500 ms, which the score uses as the earliest playable time, collapsing the child clip to zero passes at 400 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: design
- cause: immediate owner's cue mark treated as its chronological entry
- confidence: sure

## A voice waiting for an unresolved anchor is drawn at its saved start
- where: apps/playground/src/blits/score.ts:114 (clipsOf)
- scenario: Anchor a finite voice at `{ with: 'intro' }` while no voice or announcement named intro exists. The built handle waits with no placed start, but the score draws the complete clip at the saved start, typically zero. That bar says the voice plays even though the engine has no time for it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: absent placement falls back to unanchored clip geometry
- confidence: sure

## Dragging a clipped reverse child can leave its clip at the original position
- where: apps/playground/src/blits/score.ts:278 (startOf)
- scenario: Start a reverse owner at 50 ms with seek 800 ms and a rate of -1. Its forward child starts at 500 local ms and has a 400 ms pass. The child's unclipped entry is -50 ms and its score clip starts at 50 ms. Request a move to 150 ms. The edit changes the local start to 400 ms, which still puts the drawn edge at 50 ms. A local start of 300 ms would put the edge at the requested 150 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: move delta is computed from the clipped edge
- confidence: sure

## Selecting No hatch leaves an inherited hatch visible
- where: apps/playground/src/blits/score.ts:245 (edited)
- scenario: Put a keys voice without a freeze of its own under an owner with freeze after. Its score menu checks Hatch after. Select No hatch and the edit returns the voice unchanged because its own freeze is absent. Even if the voice previously had its own freeze, deleting it makes the score inherit the owner's hatch again.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: design
- cause: menu presents the effective freeze and edits the local override
- confidence: sure

## A reverse owner's staggered child can play before its score clip starts
- where: apps/playground/src/blits/clip.ts:183 (entryOf)
- scenario: Start a reverse owner at 0 with seek 550 ms and rate -1. Its forward child starts at 100 local ms with one 400 ms pass and subject delays of 0 and 100 ms. At score time zero the child clock reads 450 ms, so the delayed subject is already playing at local time 350 ms. The score uses the undelayed 400 ms boundary and starts the child's clip at 50 ms, hiding the first 50 ms of actual playback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse entry clips to the unstaggered pass boundary
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 10 findings, files read: 5 -->
