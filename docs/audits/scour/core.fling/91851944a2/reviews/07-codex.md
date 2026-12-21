## A drag drops the pointer movement on the event that removes its bounds
- where: src/fling.ts:189 (follow)
- scenario: Press at pointer Y=0 with the subject at 50 and bounds [0, 100]. Remove the bounds before the next move or release at Y=20. The drag stays at 50 and rebases its pointer origin to 20, permanently losing those 20 units of travel. The subject should follow the movement to 70 from its held position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rebasing to the incoming pointer position and returning early
- confidence: sure

## A bounds resize can fling the subject opposite to the pointer
- where: src/fling.ts:214 (follow)
- scenario: With give: 0, press at Y=0 at 0 ms, then drag to Y=80 at 100 ms within bounds [0, 100]. At 110 ms release at Y=81 just after the bounds shrink to [0, 50]. With the press sample aged out, the sampler measures only 80 → 50 and pushes at −3000 units/s, sending the subject back into the range even though the pointer moved forward. The resize should not impart release velocity.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: velocity samples combine pointer travel with bounds-driven repositioning
- confidence: sure

## A fresh vector track returns a number before its first sample
- where: src/fling/track.ts:91 (track.velocity)
- scenario: Initialize a gesture indicator by destructuring track<[number, number]>().velocity() before any pointer samples arrive. This typechecks and throws at runtime because the result is scalar 0. A vector track needs a vector zero of its configured width.
- evidence: read
- severity: medium
- fix: src/fling.ts
- size: design
- cause: an unsampled track always initializes with scalar shape
- confidence: sure

## Track velocity is typed as the position's numeric literals
- where: src/fling/track.ts:19 (Track.velocity)
- scenario: Feed samples 0 and 1 at 0 and 10 ms to track<0 | 1>() and use the result as a key into a record keyed by that union. The access typechecks but uses key 100 at runtime. The velocity needs widened numeric components.
- evidence: read
- severity: low
- fix:
- size: design
- cause: return type preserves sample literals after computing a slope
- confidence: sure

## Teardown during a press can leave the pointer captured
- where: src/fling.ts:172 (down)
- scenario: A captured press stops a glide by calling push. With the mix ready to wake, that write synchronously calls an onWake listener that unmounts the control and runs fling's disposer. The disposer removes the listeners but sees no drag yet, so it skips release. When the listener returns, down finishes installing the drag after disposal and leaves capture on the element until the browser ends it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: capture starts before the drag is registered for cleanup
- confidence: sure

## A capture-capable stand-in without a capture query can stay stuck after a missed release
- where: src/fling.ts:139 (down)
- scenario: Use the nested capture routing in test/fling.test.ts with a child stand-in that implements setPointerCapture and releasePointerCapture but omits the optional hasPointerCapture. Its parent takes pending capture and receives the release, so the child sees neither pointerup nor lostpointercapture. The child refuses every later press, including one reusing the same pointer ID that a capture-free stand-in can recover from.
- evidence: read
- severity: low
- fix:
- size: function
- cause: an unavailable capture query is treated as confirmation of capture
- confidence: sure

## The checker can accept a clone that changes a boxed value
- where: src/testing/deep.ts:167 (shellOf), src/testing/deep.ts:278 (equal)
- scenario: A patch following the documented custom clone workflow stores new Number(5) and reads it with valueOf(). Its clone accidentally returns new Number(0). The snapshot keeps Number.prototype but loses the numeric slot, and the comparator checks neither object's boxed number, so the clone can pass despite changing the value used by the patch.
- evidence: read
- severity: low
- fix:
- size: design
- cause: boxed primitive storage falls through to ordinary object handling
- confidence: sure

## A shared-buffer alias check writes into live application data
- where: src/testing/deep.ts:422 (sameStorage)
- scenario: Check a patch that packs a SharedArrayBuffer also read by a worker, using the shared-buffer round trip exercised by test/values/motion/testing-deep.test.ts. While checking for aliased storage, the checker flips byte zero and later restores it. A worker can read the temporary value as a real update, and a concurrent store before the alias read can hide the alias. The check should not modify bytes that the worker is using.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: alias detection probes the application buffer by mutating it
- confidence: sure

## A failed release can leave a glide parked outside its bounds
- where: src/fling.ts:224 (up)
- scenario: Drag a bounded glide beyond its edge, so set temporarily releases that axis from its bounds. On pointerup, its per-subject bounds callback throws because layout is unavailable, as the test stand-in already models for pointerdown. The handler clears the drag and releases capture without pushing at rest. Once layout recovers, delivering a cancel or disposing the binding does nothing, and the glide stays outside the edge until another interaction.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release discards the active drag before restoring motion after a failed follow
- confidence: sure

## An outward move snaps a hard-edge catch inward
- where: src/fling.ts:158 (down)
- scenario: With bounds [0, 100] and give: 0, catch a glide at 120 while it is springing back. The press correctly holds it at 120, but moving the pointer one unit outward snaps the subject inward to 100. The caught subject should stay held until the pointer brings it inward, as it does for a catch beyond the range of elastic drag.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: zero give bypasses the outlying-catch path
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts
src/refuse.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 10 findings, files read: 5 -->
