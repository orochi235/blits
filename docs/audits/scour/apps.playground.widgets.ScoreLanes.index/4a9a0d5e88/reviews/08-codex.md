## The end handle counts the fade-out tail as extra passes
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:61 (endEdit)
- scenario: In the ScoreLanes Controls story, wave starts at 0, has two 1 s passes and a 250 ms fade out. Set the duration control to 2 s, then drag its end 450 ms left. The requested visible end is about 1.55 s and the nearest end is 1.25 s (one pass plus fade). The calculation uses two passes as its viewport cap instead of subtracting the fade tail first, so it snaps back to two.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/gesture.ts
- size: function
- cause: viewport end converted to passes without the fade tail
- confidence: sure

## Home cannot clear a fade out
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:103 (limitEdit)
- scenario: Focus wave's fade-out control in the ScoreLanes story and press Home. Its 250 ms fade stays in place, although zero is the control's legal minimum and can be reached by ArrowLeft or a drag. Fade-in Home also becomes inert for an unbounded loop such as pulse.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: the lower limit is gated on a finite upper limit
- confidence: sure

## A move preview leaves the clip's absolute timing data behind
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:7 (clipEdit)
- scenario: Drag an unanchored playground voice whose projected out is later than its first subject's pass end, as with staggered playback. The preview moves start but still uses the original marks.out in outOf, so the bar can shorten while moving right or stretch while moving left. Named marks and the recorded fade peak also stay at their old times within the lane, while link endpoints to named marks move with the drag.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: the move translates start alone while other clip-local times are stored as score coordinates
- confidence: sure

## A link drop can anchor to a clip with no visible bar
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:119 (useGesture)
- scenario: The playground produces pending clips when voice placement is unresolved. Alt-drag an edge onto the empty timeline area of such a lane, within its provisional start and end. The hit test emits a link edit for the invisible target, and ScoreLanes then suppresses the link when it tries to draw that endpoint. Pending headers are already excluded from the equivalent hit test.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: clip hit spans include pending lanes
- confidence: sure

## A link gesture can choose the far side of a nested header
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:80 (useGesture)
- scenario: When a nested group's owner opens after the group's cue, headerOf can supply an entry later than start. Alt-press just inside that group's visible left edge when the entry is past the midpoint between the cue and the end. The gesture originates at the end, although the press was beside the left edge of the bar. The drop hit test likewise uses the cue and can select the end from the visible left side, or accept a drop in the blank area before entry.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: link hit testing uses authored extent while the bar uses visible extent
- confidence: sure

## An overlapping fade-in stays at its old slope while its handle is edited
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:12 (clipEdit)
- scenario: The playground supplies fadePeak when a fade-out starts during the incoming fade. Drag that clip's fade-in handle toward zero. The preview changes fadeIn, but slopePolygon takes its entire rising segment from the original fadePeak.at and fadePeak.weight, so even a preview of zero retains the old gradual rise.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: fade edits preserve a derived peak that overrides the edited duration
- confidence: sure

## Dragging a clip beyond its group cut previews a disappearance
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:16 (dragEdit)
- scenario: In the ScoreLanes Groups story, drag the unlocked settle clip past its 4.2 s cut. The preview puts its start after the cut and clipPolygon becomes empty. The story commit clamps the start to 4.199 s, where the clip stays in the score. The move preview should apply the same boundary as the committed edit.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: function
- cause: move limit applied only when committing the edit
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 7 findings, files read: 6 -->
