## Nested fling targets can leave the inner drag stuck
- where: src/fling.ts:132 (down)
- scenario: Press a child element inside a parent when both have fling bindings. The child's pointerdown handler requests capture and records the pointer ID, then the same event bubbles to the parent, which replaces the pending capture. The child never acquired capture, so it receives no lostpointercapture. Subsequent captured moves and the release go to the parent, leaving the child with an active ID that blocks later presses. Both bindings should be able to accept later gestures after the pointer goes up.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending pointer capture treated as acquired
- confidence: sure

## Pointer stand-ins keep capture after a release or cancellation
- where: src/fling.ts:183 (up), src/fling.ts:190 (cancel)
- scenario: A stand-in implementing the documented capture hooks routes events to the captured target until releasePointerCapture is called. After pointerup or pointercancel, fling clears its pointer ID without releasing the stand-in's capture. Unbinding afterward also skips the release because the ID is already gone. Capture should end with the gesture.
- evidence: read
- severity: low
- fix:
- size: function
- cause: gesture completion relies on implicit DOM capture release
- confidence: sure

## Reading a fresh vector track returns a scalar
- where: src/fling/track.ts:90 (track.velocity)
- scenario: Call track<number[]>() and destructure its velocity before feeding the first sample, such as when rendering initial gesture state. The public return type allows destructuring, but the implementation returns the number 0, which throws when destructured. The API needs to provide a vector zero or expose the uninitialized state in its type.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: empty track defaults to scalar regardless of its declared value type
- confidence: sure

## A failed press can leave pointer moves using uninitialized drag state
- where: src/fling.ts:142 (down)
- scenario: A custom motion supplies a bounds callback that throws while its layout is unavailable. Fling has already captured the pointer and recorded its ID when the callback throws, but it has not set the drag origin. A later move with that same pointer still calls place and sends NaN to the motion's set method on the first gesture, or calculates the value from an earlier gesture's state. A failed press should leave no active drag.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer ownership committed before drag initialization succeeds
- confidence: sure

## Track promises sample literal types for computed velocities
- where: src/fling/track.ts:90 (track.velocity)
- scenario: Add 0 at 0 ms and 1 at 10 ms to track<0 | 1>(). Both samples satisfy its input type, but velocity() returns 100 while TypeScript types it as 0 | 1. A caller using that union as an exhaustive dispatch key can call a missing handler. The output type should allow general numeric velocities while preserving the scalar or vector shape.
- evidence: read
- severity: low
- fix:
- size: design
- cause: computed numeric components cast to the sample's original type
- confidence: sure

## Files read
src/fling.ts
src/fling/track.ts

<!-- done: 5 findings, files read: 2 -->
