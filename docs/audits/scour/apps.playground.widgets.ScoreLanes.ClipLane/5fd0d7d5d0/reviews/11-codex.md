## Named links can use an inherited object property as their time
- where: apps/playground/src/widgets/ScoreLanes/link.ts:20 (markAt)
- scenario: A display link names the custom mark `constructor` before that mark has a placed time on a lane with a regular `marks` object. With no matching inner mark, the lookup returns the Object constructor, and the link path gets a NaN x coordinate. An unresolved custom mark should leave the link absent.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/link.ts
- size: line
- cause: unchecked lookup on the built-in marks object
- confidence: sure

## The fallback time for a link to fade-in adds a hidden lead twice
- where: apps/playground/src/widgets/ScoreLanes/link.ts:41 (linkTime)
- scenario: A preview clip starts at 100 ms, hides its first 150 ms through `lead`, and has a 400 ms fade-in with no placed `in` mark yet. Its visible slope reaches full weight at 500 ms because the fade began at the cue. A link to `in` ends at 650 ms instead.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/link.ts
- size: line
- cause: measuring fade-in from the first visible body time
- confidence: sure

## The fallback time for a cut clip's out link can miss the drawn fade
- where: apps/playground/src/widgets/ScoreLanes/link.ts:44 (linkTime)
- scenario: A fixture clip's own out is 1900 ms and its fade would end at 2400 ms. Its group cuts it at 2200 ms with a 100 ms cut fade. The visible slope starts falling at 1900 ms, but an explicit `out` link without a placed mark points to 2100 ms. The fallback should use the same fade boundary as the polygon.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/link.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: link uses only the cut fade when the clip's own fade starts earlier
- confidence: sure

## A link to an unresolved coast is drawn at the lane end
- where: apps/playground/src/widgets/ScoreLanes/link.ts:47 (linkTime)
- scenario: A display link with `to.edge: 'end'` and `to.mark: 'coast'` names an open loop with no placed coast. The renderer draws the link to the right edge of the viewport. The viewport edge moves when duration changes, while the coast still has no score time. The link should wait for a resolved coast.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/link.ts
- size: line
- cause: unresolved coast falls through to the generic end fallback
- confidence: sure

## Alt-dragging from an open group's right edge writes its start anchor
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:84 (beginHeaderLink)
- scenario: In the playground, Alt-drag from the right side of a group bar that extends to the viewport edge because the group is still open. Even when the press is right against that edge, the gesture emits `from.edge: 'start'`. Dropping on another bar can reposition the group when the documented nearer-edge gesture calls for ending it there. A drop onto the same right side of an open bar already selects its end.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/gesture.ts
- size: line
- cause: the source-side nearer-edge rule excludes an open header's end
- confidence: sure

## The documented open-loop arrow drag does not set one pass
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:150 (onUp)
- scenario: In Arrangement at 6000 ms, drag pulse's arrow 60 score units left. Its visible pass position starts at about 8.33 passes and the drag snaps it to 8. The README says dragging the arrow either way sets one pass, as Enter does. The drag and Enter perform different edits, so the documented gesture cannot be used as stated.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: the README describes the click and keyboard action as drag behavior
- confidence: sure

## An unmatched clip draws a hatch indicating that subjects hold its pose
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:212 (ClipLane)
- scenario: Give a finite keys voice a target expression that selects no subjects and choose an after hatch. The score producer marks it empty, as with the unmatched target in `apps/playground/test/score-placed.test.ts`. The body disappears, but the lane still draws a tail hatch from the cue to the end of the score. With no subjects selected, nothing can hold the voice's ending pose there.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: line
- cause: hatch rendering checks pending and skipped but ignores empty
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/gesture.ts
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/link.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 7 findings, files read: 7 -->
