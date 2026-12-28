## Backward clips lose their hatch direction after choosing Both or No hatch
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:95 (withHatch)
- scenario: In a stateful ScoreLanes caller such as the story harness, a backward clip with authored Before and a displayed after hatch is edited to Both, then Before again. The second edit shows the hatch on the before side. The same loss occurs after clearing the hatch and setting it again. Choosing a hatch must preserve the direction of the clip's clock.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/clip-edit.ts
- size: design
- cause: direction inferred from the current one-sided hatch
- confidence: sure

## Moving a clip shifts an independent end anchor in the link preview
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:43 (withStart)
- scenario: Give a voice an end anchored to another voice's mark but leave its start free, then drag the body earlier. Its fixed cut stays at the score time set by the anchor, but the local edit shifts its placed end mark. ScoreLanes renders the link from that shifted end while dragging, so the connector moves away from the locked end and jumps back when the score is rebuilt on release.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/clip-edit.ts
- size: design
- cause: translating external marks as if they depend on the cue
- confidence: sure

## Shortening a clip can leave its fade-in mark past its new end
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:60 (withPasses)
- scenario: Drag an ordinary two-pass clip with 1 s passes and a 1.5 s placed fade-in down to one pass. The preview clamps the fade-in to 1 s, yet keeps the placed in mark at 1.5 s. A connector waiting on in still meets the old time, even though the edited bar stops rising by 1 s. A shortening to before the engine's in mark needs to update or clear that mark along with the fade.
- evidence: read
- severity: medium
- size: function
- cause: fade clamped after marks are updated
- confidence: sure

## The pass handle can lengthen a clip whose fade already reaches its fixed cut
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:41 (endRoom)
- scenario: Start a clip at 0 with 1 s passes, two passes, and a 500 ms fade-out under a group that ends at 2.4 s. Its end is already drawn at the cut. A 500 ms right drag changes it to three passes, and the End key reaches the same extra pass. The cut is still at 2.4 s, so the edit changes the voice's repeat behavior without extending the clip. The pass handle should already be at the cut when it is drawn there.
- evidence: read
- severity: medium
- size: function
- cause: converting the cut to passes without accounting for the fade tail
- confidence: sure

## A staggered clip's pass preview can show hits from an extra loop
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:55 (withPasses)
- scenario: Give a voice a 600 ms period, hits on its own clock, and a positive stagger with the last subject starting 400 ms after the first. Shorten the voice to one authored loop using its displayed stop of 1⅔ passes. With the hit clock starting at the cue, the preview rounds the displayed count to two and draws a second iteration of the hit ticks. Committing the edit books and displays only one iteration.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/clip-edit.ts
- size: design
- cause: using staggered body extent to infer repetitions on the hit clock
- confidence: sure

## Pass dividers before time zero can draw through the lane label
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:227 (passLines)
- scenario: Pass a pre-roll clip like those in scoreLanes.test.ts with start -2000 ms, a 1000 ms period, and three passes. Its polygon starts at score time zero, but passLines emits a divider at -1000 ms and ClipLane draws it without a lane clip path. With a 300-unit label column and a 4 s viewport, that divider lands inside the label column. Only dividers inside the score should render.
- evidence: read
- severity: low
- size: function
- cause: upper viewport bound applied without a lower bound
- confidence: sure

## A clip entering during its group's fade-out draws at full height
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:116 (fallStart)
- scenario: In a composition like owner fade, with a group fading from 2.4 s to 2.8 s, set a finite-period member to enter at 2.6 s and run past the group end. Its clip begins at full height and fades over the remaining 200 ms because the fall onset is clamped to the member's entry. The drawing should enter halfway down the group's fade.
- evidence: read
- severity: low
- size: function
- cause: moving the fade onset instead of clipping an existing slope
- confidence: sure

## An outward arrow on a focused pass slider can scroll the page
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:86 (keyEdit)
- scenario: In the arrangement story, reduce rewind to its first pass stop and press ArrowDown again while the pass slider has focus. stepEnd returns null and the handler leaves the browser's default scrolling behavior enabled. The slider should consume its navigation key at a bound without emitting an edit.
- evidence: read
- severity: low
- size: function
- cause: suppressing the keyboard default only when an edit is emitted
- confidence: sure

## A group bar and its end links stay behind when its last member is extended
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:227 (Lanes)
- scenario: Put a single finite clip under an owner with no end anchor, link another clip to that owner's end, and drag the member's pass handle to add a pass. The clip preview grows through the old group end, but the header and the link stay at that old end until release. The preview should move the owner end with the member that determines it.
- evidence: read
- severity: low
- size: design
- cause: preview applied only to clips while rendering raw headers and header endpoints
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 9 findings, files read: 5 -->
