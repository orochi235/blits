## Choosing a one-sided hatch can put it on the wrong edge of a backward clip
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:97 (withHatch)
- scenario: In the ScoreLanes story, use the backward rewind clip's menu to choose Hatch before, or start a backward clip with named hatch both and choose Hatch before. Both an unhatched clip and a clip hatched on both sides fail the one-sided reversal test, so the edit paints the left edge. On a backward clock Hatch before belongs on the right, as the playground's clip producer shows.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: playback direction inferred from the current hatch
- confidence: sure

## A fade-out preview moves a fixed end anchor
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:25 (clipEdit)
- scenario: Give a voice a 1000 ms pass and a numeric end anchor at 1400 ms, with a 400 ms fade-out. Shorten that fade with the handle to 200 ms. The preview puts the end and any link to it at 1200 ms. The committed edit leaves the end at 1400 ms and moves the start of the fade to 1200 ms.
- evidence: read
- severity: medium
- size: function
- cause: every fade-out edit assumes the end follows the out mark
- confidence: sure

## Moving a clip shifts its fixed end mark in the drag preview
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:43 (withStart)
- scenario: Give a clip a movable start and a fixed numeric end at 1500 ms within its natural three-pass run. Anchor another voice after it. Drag the first clip 200 ms later. Its cut stays at 1500 ms, but the preview moves the end mark and the link endpoint to 1700 ms until release.
- evidence: read
- severity: medium
- size: design
- cause: the move translates all built-in marks regardless of what placed them
- confidence: sure

## Resizing a staggered voice can preview hits from a loop that will never play
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:57 (withPasses)
- scenario: Add a hit at phase zero and a 150 ms stagger per column to the marks-and-hits preset's 600 ms on-beat voice, with its eight columns. Drag to the stop for one authored loop. The drawn span is 2.75 passes with tickStart zero, so the preview sets tickPasses to three and shows hits in two additional loops. The committed voice books only one loop.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: drawn subject span is rounded to infer the authored loop count
- confidence: sure

## An end drag counts fade-out time as extra passes when it snaps to a cut
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:43 (endRoom)
- scenario: Give a voice a 500 ms period, a 200 ms fade-out and a fixed group end 1600 ms after its body starts. Drag its two-pass end well past the cut. Three passes already reach the cut because their fade runs through 1700 ms, but the snap writes four passes. Removing the group end later exposes the unwanted fourth pass.
- evidence: read
- severity: medium
- size: function
- cause: cut position converted to passes without the trailing fade
- confidence: sure

## A pass slider scrolls the page when an arrow reaches its limit
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:86 (Lanes.keyEdit)
- scenario: In the Arrangement story, focus the rewind clip's pass slider, press Down to reach its first stop, then press Down again. stepEnd returns null and the handler lets the browser scroll the page. A focused slider should consume its arrow keys at either bound.
- evidence: read
- severity: low
- size: line
- cause: default action suppressed only when an edit is emitted
- confidence: sure

## A group cut before an interrupted fade-in makes the clip appear too loud
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:218 (clipPolygon)
- scenario: Give a linear fade-in 1000 ms, place the clip's own out at 400 ms and use a nonzero fade-out. The producer records a peak of 0.4 at 400 ms and rewrites the shown fade-in length to 400 ms. Put that clip under a group ending abruptly at 300 ms. Dropping the peak makes the bar reach height 0.75 just before the cut, although the original fade has reached only 0.30 there.
- evidence: read
- severity: medium
- size: function
- cause: cutting away the peak discards the incoming slope's weight
- confidence: likely

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 7 findings, files read: 5 -->
