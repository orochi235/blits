## A cut clip previews a move that the story cannot commit
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:16 (dragEdit)
- scenario: In the Groups story drag the unlocked settle clip past its 4200 ms cut → the preview start crosses the cut and the bar disappears, but releasing puts the start at 4199 ms because editClips clamps the same edit. The preview should honor the commit limit.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: function
- cause: cut constraint applied only on commit
- confidence: sure

## Home cannot zero the fade-out control
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:101 (limitEdit)
- scenario: Focus the Controls story wave's fade-out control and press Home → its 250 ms fade stays in place, even though zero is the control's advertised minimum and is reachable with arrow keys.
- evidence: read
- severity: low
- fix:
- size: line
- cause: minimum edit gated on finite maximum
- confidence: sure

## A shorter pass count can leave the preview at the old fade-out time
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:9 (clipEdit)
- scenario: Shorten a placed two-pass Playground clip with an ordinary pass-derived out mark to one pass → the preview keeps marks.out from the two-pass run. Geometry still uses that later time for the fade-out and end until the committed score is rebuilt, so the handle fails to preview its new position.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: pass-dependent placement survives a pass edit
- confidence: sure

## A nested group header restarts its fade at its visible entry
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:131 (headerExtent)
- scenario: A nested Playground group whose entry follows its start, as scoreHeaders can produce, first becomes visible partway through its placed fade → the header bar is drawn at zero weight on entry and reaches full height a whole fade duration later. The slope should reflect the fade already elapsed at entry.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: visible entry reused as fade origin
- confidence: sure

## A vertical pointer twitch can turn a loop-button click into a long finite loop
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:146 (onUp)
- scenario: In the Controls arrangement press pulse's loop-end button, move only vertically, then release at the same X → onMove can preview eight passes because endEdit snaps the visible 6000 ms boundary relative to pulse's 1000 ms start and 600 ms pass. The non-null preview makes the release commit eight passes even though its horizontal delta is zero. Clicking without the vertical move or pressing Enter sets one pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preview presence treated as horizontal movement
- confidence: sure

## A link can drop onto a waiting clip with no displayed bar
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:120 (onUp)
- scenario: Drag an Alt-link over a Playground voice whose placement is pending and release inside the nominal span in its otherwise empty lane → that clip is treated as a target, although waiting clips have no bar and ScoreLanes suppresses links to them. Pending headers are already excluded from the same hit test.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pending filter applied only to headers
- confidence: sure

## The visible extension of an instantaneous group cannot receive a link
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:123 (onUp)
- scenario: Drop an Alt-link on the interior of a visible instantaneous header's minimum-width bar → hit testing uses the underlying zero-length interval, so only the exact start coordinate can receive the drop. The rendered bar should be a drop target across its visible width.
- evidence: read
- severity: low
- fix:
- size: function
- cause: link hit testing omits header display extent
- confidence: sure

## Open-score touch gestures compete with browser scrolling
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:127 (Lanes)
- scenario: On a touch device drag in the open score inside its scrollable area, especially when a grouping drag crosses lanes vertically → the browser can claim the movement for scrolling and send pointercancel, which discards the edit even after capture. Closed strips declare touch-action none, but the open score has no corresponding protection for its gesture surfaces.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
- size: line
- cause: missing touch-action on open gesture surfaces
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 8 findings, files read: 6 -->
