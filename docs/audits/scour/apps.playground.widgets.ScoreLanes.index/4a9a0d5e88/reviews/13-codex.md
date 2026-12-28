## Moving a clip shifts its independently anchored out in the drag preview
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:43 (withStart)
- scenario: In the freeze handover preset, drag rise 200 ms later without moving drop. The preview shifts rise's placed out from 2000 to 2200 ms and its end from 2400 to 2600 ms. On release rise still waits for drop at 2000 ms, so its fade jumps back. The preview should keep the anchored out and the end that follows it at their existing times.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: move preview treats every placed mark as start-relative
- confidence: sure

## Resizing a staggered clip can preview hits from a loop the edit removes
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:57 (withPasses)
- scenario: Add an at-zero hit to the stagger wave preset and drag the open clip to its first finite stop. Its 1200 ms pass and 1140 ms of stagger give a one-loop bar 1.95 visible passes, with hit phase zero at clip start. Rounding 1.95 previews two hit passes, including an extra notch at 1200 ms inside the staggered tail. Committing the first stop sets the authored loop count to one, so only the first notch is booked.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: rounded bar length substituted for authored loop count
- confidence: sure

## The arrangement story hatches the wrong edge of its backward clip
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:97 (withHatch)
- scenario: In the arrangement story, select rewind and choose the before hatch from the menu. The clip starts with neither edge frozen, so orientation inference falls through to forward and draws the hatch before its visible run. A backward clip's before hatch belongs after its visible run. Choosing both also destroys the information needed to interpret a subsequent one-sided choice.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx, apps/playground/src/blits/clip.ts
- size: design
- cause: playback direction inferred from the current hatch
- confidence: sure

## A link edit can name different source clips for the story and the playground
- where: apps/playground/src/widgets/ScoreLanes/index.ts:119 (ClipEdit)
- scenario: A typechecked link edit can set clip to wave and link.from.clip to pulse, with a target of settle. The story's editLink updates pulse's link while the playground's applyEdit writes wave's anchor. The edit should have a single source identity.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/gesture.ts, apps/playground/src/blits/score.ts, apps/playground/test/score-placed.test.ts, apps/playground/test/scoreLanes.test.ts, apps/playground/test/score.test.ts, apps/playground/test/wire.test.ts
- size: design
- cause: duplicate source identifier
- confidence: sure

## Pass dividers from before zero can paint in the lane label column
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:232 (passLines)
- scenario: Use the −300 ms pre-roll clip covered by scoreLanes.test.ts with a 250 ms pass and two passes. The body begins at 0 on screen, but passLines returns its −50 ms divider and ClipLane draws it inside the label column, at x=129.25 on that fixture's 4000 ms score. Dividers before the visible time axis should be omitted, with later dividers retaining their phase.
- evidence: read
- severity: low
- fix:
- size: function
- cause: divider iteration lacks a lower view bound
- confidence: sure

## A secondary click on the score background clears the selection
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:135 (Lanes)
- scenario: Select wave in the arrangement story and right-click an unused spot on the score. The background pointer handler sends onSelect(null), closing wave's menu and clearing its selection. The clip and ruler handlers decline the same secondary press, and the background should preserve selection as well.
- evidence: read
- severity: low
- fix:
- size: line
- cause: background selection bypasses the primary-button guard
- confidence: sure

## The pass drag snaps using unfaded lengths at a fixed cut
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:79 (endEdit)
- scenario: Use the playground's owner end anchor and voice fade controls to place a fixed cut at 2750 ms on a looping 1000 ms voice starting at zero with a 600 ms fade-out. Drag its displayed end 800 ms left to 1950 ms. The widget snaps to two passes, which draw to 2600 ms, even though one pass draws to 1600 ms and is closer. The cut and the pass stops should be compared in the same displayed time coordinates.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cut threshold and natural pass stops use different end coordinates
- confidence: sure

## Wide announced mark labels can overprint ruler ticks
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:75 (clearTicks)
- scenario: In a 6000 ms score with the default label width, use the announced-marks editor to place 開始時刻 at 1330 ms. The fixed 6.2 units per character puts the estimated label start near x=303 and retains the 1s label ending near x=299. At ordinary UI font sizes the four full-width glyphs extend left into the tick label. Collision checks should use the mark's rendered width or a width estimate that accounts for full-width text.
- evidence: read
- severity: low
- fix:
- size: function
- cause: uniform character widths in collision checks
- confidence: likely

## Group brackets can disappear past the left edge of the score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:189 (Lanes)
- scenario: Use the playground's supported 64 voices and give each pair of voices in lanes i and i+32 a separate role. All 32 bracket spans overlap. With the default 140-unit label column, the bracket in column 31 is drawn at x=−19 and is clipped entirely, so its group has no bracket. The bracket layout should keep the grouping cues visible within the score.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: fixed bracket spacing without a column-width limit
- confidence: sure

## A pass slider scrolls the page when an arrow key reaches its limit
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:87 (keyEdit)
- scenario: In the arrangement story, focus wave's pass slider, use Home to set it to one pass, then press ArrowDown. stepEnd returns no edit at the minimum, and keyEdit leaves the browser's ArrowDown scrolling action active. The focused slider should consume the arrow key while keeping the pass count at one.
- evidence: read
- severity: low
- fix:
- size: line
- cause: default action canceled only when the value changes
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 10 findings, files read: 5 -->
