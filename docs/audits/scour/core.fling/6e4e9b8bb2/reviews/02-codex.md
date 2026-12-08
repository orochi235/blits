## A subject caught beyond drag reach takes thousands of extra pixels to bring back to the edge
- where: src/fling.ts:156 (place)
- scenario: Catch a glide at 1200 with bounds [0, 1000], give 120 and scale 1, then drag inward by 200 pixels. The subject should have reached 1000 after following the pointer in, but `Math.max` switches to the resistance curve at about 1119. It takes 21,600 pixels of inward drag to reach 1000.
- evidence: read
- severity: medium
- fix: src/fling.ts
- size: function
- cause: far-out recovery uses the inverse drag position at 99 percent resistance as its origin
- confidence: sure

## Dragging outward can move a subject that was caught beyond reach
- where: src/fling.ts:163 (place)
- scenario: Catch a subject at 1118.81 with upper bound 1000 and give 120. It qualifies as beyond reach because the cutoff is 1118.8. Drag outward by 200 pixels and the resistance curve puts it above 1118.81, overriding the hold even though the pointer has only moved farther out. The subject should stay where it was caught until an inward drag.
- evidence: read
- severity: low
- fix: src/fling.ts
- size: function
- cause: resistance output can override the far-out hold in the outward direction
- confidence: sure

## An exception during drag initialization leaves the failed pointer active
- where: src/fling.ts:142 (down)
- scenario: A glide uses a per-subject bounds callback that throws on a press. Fling has already captured the pointer and stored its ID, but has yet to initialize the drag origin or its samples. The next move runs with empty or previous-gesture coordinates and can pass NaN or stale positions to the motion. A failed press should leave no active drag or capture.
- evidence: read
- severity: low
- fix: src/fling.ts
- size: function
- cause: capture and active ID committed before fallible initialization
- confidence: sure

## Normal release and cancellation leave capture held on stand-in targets
- where: src/fling.ts:183 (up and cancel)
- scenario: A stand-in implements both capture methods and routes pointers to the captured target until released. It dispatches an up or cancel, but fling only clears its internal ID. Even calling the disposer afterward leaves capture held because the disposer sees no active pointer. A completed drag should give up its capture. DOM targets normally perform implicit release, so the failure affects targets without that behavior.
- evidence: read
- severity: low
- fix: src/fling.ts
- size: function
- cause: capture cleanup relies on DOM implicit release outside teardown
- confidence: sure

## A nonfinite scale can write NaN on a click without movement
- where: src/fling.ts:87 (fling)
- scenario: Pass scale Infinity, for example from a units-per-pixel conversion made before an element has a nonzero height. On a press and release at the same pixel, `place` multiplies zero travel by Infinity and passes NaN to `motion.set`. The invalid scale should be rejected before the gesture can corrupt the subject.
- evidence: read
- severity: low
- fix: src/fling.ts
- size: line
- cause: scale lacks finite-value validation
- confidence: sure

## A fresh vector track returns a scalar that violates its return type
- where: src/fling/track.ts:43 (track)
- scenario: Create `track<number[]>()` and call `velocity().map(Math.abs)` while preparing the first frame. TypeScript accepts the array method, but the documented fewer-than-two-samples case returns scalar 0 before the first add and the call throws. The API needs an initial shape or an explicitly uninitialized result.
- evidence: read
- severity: medium
- fix: src/fling/track.ts
- size: design
- cause: the shape is inferred from samples but the return type promises it before any samples exist
- confidence: sure

## High-resolution epoch timestamps can halve the measured slope
- where: src/fling/track.ts:74 (velocity)
- scenario: Add position 0 at 1700000000000 ms and position 1 at 1700000000000.000244140625 ms, one representable clock step later. Their mean rounds to the first timestamp, so the time deviations used in the regression are zero and one full step. The result is 2048000 units per second instead of 4096000. Computing differences from a sample time first preserves the measured interval.
- evidence: read
- severity: low
- fix: src/fling/track.ts
- size: function
- cause: time centering rounds at the absolute timestamp magnitude
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts

<!-- done: 7 findings, files read: 2 -->
