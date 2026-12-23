## Shortening a placed clip can leave its preview at the old end
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:9 (clipEdit)
- scenario: Drag the pass handle of a played clip with a placed out mark from two passes to one → the preview changes the pass count, but outOf still takes the old mark as a lower bound, so the bar and end handle can remain at the old end until release. The preview should show the prospective endpoint.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: stale absolute out mark survives a pass edit
- confidence: sure

## Hatch edits leave the clip's explicit hatch metadata stale
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:14 (clipEdit)
- scenario: Apply a before-to-after hatch edit to a typed clip with hatch set to before → the freeze flags change but hatchOf still returns before. The next hatch menu should reflect the edited choice.
- evidence: read
- severity: low
- fix:
- size: line
- cause: edit updates flags but skips explicit hatch
- confidence: sure

## A cut clip can disappear during a drag and jump back on release
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:72 (Lanes)
- scenario: In the Groups story, drag settle right beyond its 4200 ms group cut → the preview takes its start past the cut and draws no body, but the story commits a start of 4199 ms. The preview should show the same bounded move.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/clip-edit.ts, apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: function
- cause: cut constraint exists only in commit path
- confidence: sure

## A clipped end handle snaps at the wrong pointer position when the clip fades out
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:58 (endEdit)
- scenario: In the Controls story set duration to 2000 ms, then drag wave's right-edge handle back to about 1600 ms. The one-pass bar ends at 1250 ms and the two-pass bar at 2250 ms, so the release is nearer the one-pass end. The calculation reads 1.6 passes and keeps two, because it converts the clipped bar end as though it were a pass boundary.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clipped bar endpoint and pass endpoint use different origins
- confidence: sure

## Home cannot reset the fade-out control to its minimum
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:102 (limitEdit)
- scenario: Focus wave's 250 ms fade-out control in the Arrangement story and press Home → the edit is discarded because the maximum is infinite, although the minimum is 0 ms. Home should select the first legal value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: maximum check also gates the minimum
- confidence: sure

## Returning an open-loop drag to its origin still truncates the loop
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:146 (useGesture)
- scenario: Drag pulse's loop arrow left in the Arrangement story, move back to the exact starting pointer position, and release → an existing preview makes this a drag even with zero displacement, and the finite viewport snaps the infinite loop to eight passes. A drag returned to its origin should leave the loop open, while a press without a drag should still perform the button action.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preview presence triggers a finite snap at zero displacement
- confidence: sure

## Link drops can target invisible clips
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:119 (useGesture)
- scenario: Alt-drag a link onto the blank timeline of a voice waiting for placement with a positive pass and an open loop. The score lays out this voice as pending and draws no body, but the target scan includes its authored start through the viewport's end and emits a link. A drop on blank timeline should not target the pending voice.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: clip hit testing ignores pending state
- confidence: sure

## Link drops use the hidden prefix of a group bar
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:122 (useGesture)
- scenario: When an owner hides a nested group until its entry, for example start 500 ms, entry 1500 ms, and end 2200 ms, drop near the left of the visible bar at 1550 ms → the code chooses end because it measures from 500 ms. Relative to the rendered extent it should choose start. The same hit test also accepts drops in the blank interval before entry.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: header hit testing bypasses rendered extent
- confidence: sure

## A late-entry group restarts its drawn fade at the visible edge
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:121 (headerExtent)
- scenario: Render a nested group whose header starts at 500 ms, enters at 700 ms, and has a 400 ms placed fade-in measured from its start → the bar starts at zero height at 700 ms and reaches full height at 1100 ms. The clipped bar should already be halfway up at entry and reach full height at 900 ms.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: visible entry replaces fade origin
- confidence: sure

## Moving a placed clip leaves its absolute out and fade geometry behind
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:7 (clipEdit)
- scenario: Drag a placed two-pass clip earlier by 500 ms → the pass geometry moves but the old absolute out mark keeps the bar ending at its previous time. A fade peak and named marks can likewise stay at the old coordinates while ScoreLanes shifts links to those marks. The whole preview should agree about the moved clip's time.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: move changes only start on a clip with absolute times
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 10 findings, files read: 6 -->
