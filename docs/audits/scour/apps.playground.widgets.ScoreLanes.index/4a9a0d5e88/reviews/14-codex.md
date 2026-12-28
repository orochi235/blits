## Moving a clip also moves the rendered endpoint of its fixed end anchor
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:43 (withStart)
- scenario: In the playground, link a movable keys clip's end to another voice's edge so it cuts the first clip short. Drag the first clip's body while leaving it before the cut. The preview leaves the bar's cut at its anchored time but shifts the clip's placed end mark by the drag delta. The link follows that shifted mark until release, although the anchor and the cut remain fixed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: placed marks shift independently of cut mobility
- confidence: sure

## Fade-in edits erase an overlapping fade's peak in the preview
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:21 (clipEdit)
- scenario: In the playground, give a 500 ms keys voice a 1000 ms fade-in and a 200 ms fade-out. Drag the fade-in grip right. The engine-derived clip records a half-height peak at out and exposes the truncated 500 ms rise as fadeIn. The drag caps its edit at 500 ms but clears the peak, drawing a full-height bar before release. The edit also changes the authored fade-in to 500 ms even though the gesture was to lengthen it.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx, apps/playground/src/blits/clip.ts
- size: design
- cause: authored fade duration and displayed rise share one field
- confidence: sure

## End drags snap to passes whose fades still run past the cut
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:43 (endRoom)
- scenario: In an owner with a fixed end, set a member to start at 0 with three 1000 ms passes and an 800 ms fade-out, and set the owner to end at 2200 ms. Drag the cut edge left by 400 ms. The edit snaps to two passes whose fade still ends at 2800 ms, leaving the drawn edge at 2200 ms. One pass plus the fade ends at 1800 ms, exactly where the pointer was dropped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cut snapping measures pass ends without their fade tails
- confidence: sure

## A pre-roll pass divider can appear inside the label column
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:231 (passLines)
- scenario: Extend the pre-roll clip input used by the ScoreLanes tests to start at −600 ms with two 500 ms passes on a 4000 ms score. The first divider is emitted at −100 ms and ClipLane draws it at x=118.5 with the default label width of 140. The bar is clipped at time zero, so only dividers on the time axis should be drawn.
- evidence: read
- severity: low
- fix:
- size: function
- cause: divider generation clips only at the right edge
- confidence: sure

## A drag preview leaves the owning group's end and links at their previous times
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:228 (Lanes)
- scenario: In the playground, use an owner without an end anchor and give it one finite keys member. Drag the member's end to add a pass. The member preview extends beyond the owner's header bar, and any link to the owner's end stays at the old time. Releasing the drag recompiles the score and moves both. The preview should show the owner ending with its member throughout the drag.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/clip-edit.ts, apps/playground/src/blits/score.ts
- size: design
- cause: drag preview applies only to the edited clip
- confidence: sure

## Pass edits can preview more hit notches than the new loop will book
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:57 (withPasses)
- scenario: Add a hit at 100 ms to the stagger-wave preset and set its voice to one loop. Its 1200 ms pass and 1140 ms stagger span make the first visible stop 1.95 passes. Drag to the next stop at 2.95 passes. The phase starts at zero, so the preview rounds the visible span to three authored passes and draws a third notch at 2500 ms. On release loopAt maps the stop to two loops, which book two hits.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: visible pass span is used as the authored loop count
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 6 findings, files read: 5 -->
