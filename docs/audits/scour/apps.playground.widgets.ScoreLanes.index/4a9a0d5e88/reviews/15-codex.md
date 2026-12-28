## Dragging a clip's end previews its link stretching while the dependent clip stays put
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:72 (Lanes)
- scenario: In the playground, extend an ordinary finite clip whose end anchors another clip's start, as in the Anchors preset. The preview updates only the edited clip's end. The anchored clip and its end stay at their old times while the connecting line stretches. Releasing the pointer rebuilds the score and the dependent clip jumps to its new time. The drag should preview the timing the edit will commit.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/blits/score.ts
- size: design
- cause: clip-local projection of a score-wide edit
- confidence: likely

## A small left drag on a view-clipped end can discard whole passes before the handle moves visibly
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:80 (endEdit)
- scenario: In the ScoreLanes Controls story, set duration to 1500 ms. Wave has two 1000 ms passes and a 250 ms fade. Its end is drawn at 1500 ms, so the drag starts at 1.25 passes in the calculation. Drag left by 1 ms and it immediately snaps to one pass and commits an end at 1250 ms. A drag starting at the clipped position should keep the current passes until it crosses the snap threshold, rather than treating the viewport as an already-applied trim.
- evidence: read
- severity: low
- size: function
- cause: clipped drag origin has no no-change snap point
- confidence: sure

## Moving an end-anchored clip drags its fixed end mark away from its cut
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:43 (withStart)
- scenario: In the playground, Alt-drag a looping clip's end to the end of another clip, then drag the looping clip's body earlier. Its placed end mark should stay on the target. The local preview preserves the fixed cut but shifts the end mark, and the link renderer uses that shifted mark. The preview shows the link detached from the cut until release.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: moving every placed mark with the cue regardless of its anchor
- confidence: sure

## Extending an interrupted fade-in can shorten the authored fade
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:20 (dragEdit)
- scenario: Use the voice from the interrupted-fade case in apps/playground/test/score-placed.test.ts. It has a 1000 ms fade-in interrupted by an out anchor at 400 ms. The score clip stores 400 ms in fadeIn and carries a peak at 40% weight. Drag the fade-in handle 100 ms right. The editor computes 500 ms from the displayed duration and can clamp it further at the cut. The commit writes the result as the authored duration, so an increase gesture shortens the original 1000 ms fade and raises the weight reached at 400 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
- size: design
- cause: using the visible rise duration as the authored edit baseline
- confidence: sure

## Arrow keys fall through to page scrolling at the end control's limits
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:84 (keyEdit)
- scenario: Tab to the rewind pass slider in the Arrangement story, which starts at its maximum of 1.25 passes. Press ArrowUp on a scrollable Storybook canvas. stepEnd returns null because there is no higher stop, so keyEdit does not prevent the default browser scroll. The focused slider should consume its arrow key at the limit as well as between stops.
- evidence: read
- severity: low
- size: line
- cause: suppressing default slider keys only when they produce an edit
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts
<!-- done: 5 findings, files read: 5 -->
