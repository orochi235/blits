## A paced retarget subtracts a starting velocity its curved segment does not have
- where: src/values/motion/key-bend.ts:84 (derivativeAt)
- scenario: Retarget a moving 2D subject with pace 'stop' and an incoming handle at the first destination. The rebuilt span has its first control point at the current position and can have a nonzero second control offset. Near phase 0, the length table maps distance linearly to Bézier parameter within its first cell, and the cubic's displacement starts quadratically. The rendered span therefore has zero initial velocity, while pathStart reports the normalized forward tangent scaled by the span length. The bend subtracts that reported velocity from the incoming velocity and starts at the wrong speed.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: analytic arc-length derivative used for a piecewise-linear inverse
- confidence: sure

## Keyframe copies erase symbol fields inside otherwise valid channel values
- where: src/values/motion/patch.ts:554 (deepCopy)
- scenario: Use a plain object as a replacement channel's value, with an enumerable symbol field that tags it, for example a unique PENDING symbol in a typed status record. A stop read through keys returns a record without the tag. The channel name is an ordinary string, and the engine's pose copy preserves enumerable symbol fields inside values. A keyframe should preserve the same tag.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: Object.entries excludes symbol fields
- confidence: sure

## A class-provided face loses its heading configuration when keys snapshots it
- where: src/values/motion/patch.ts:621 (given)
- scenario: Supply face as an object with own channel and along fields and a stable offset getter on its class prototype, returning 180 for a backward-facing sprite. The value satisfies KeyFace, but spreading it drops offset and the sprite faces forward. If channel and along are also prototype getters, the snapshot drops them and the constructor rejects the face.
- evidence: read
- severity: low
- fix:
- size: line
- cause: spreading settings omits inherited properties
- confidence: sure

## An incoming path handle is silently dropped when its stop omits the position
- where: src/values/motion/patch.ts:226 (build)
- scenario: Combine independently timed position and opacity stops. Put an incoming position handle at the opacity-only stop at phase 0.5, where the author intended to key position as well. Keyframe accepts the handle even though it has no position at that phase, and build silently drops it before handle validation. The path stays straight with no indication that the supplied control cannot act. Reject the orphaned handle or require the matching position in the stop type.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: handle presence is independent of point presence
- confidence: sure

## A delayed retarget leaves at the wrong speed if its clock changes during the wait
- where: src/values/motion/patch.ts:476 (readKeys)
- scenario: Take over a moving x channel with a one-second keys voice using from: 'current' and delayBy returning 200 ms. Probe during the wait at rate 1 so the voice captures the base and incoming slope. Change the voice rate to 2 before the channel leaves the base. The bend still uses the slope converted to voice time at rate 1, so the channel starts at twice the incoming speed in mix time. CueOptions promises it stands still for the wait and then leaves at the subject's speed in mix time.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: velocity is converted to the departure clock before the wait
- confidence: sure

## Snapshotting a class-provided handle drops its control offset
- where: src/values/motion/patch.ts:582 (keys)
- scenario: Implement KeyHandles with a stable out getter on a class that returns [0, 10], and attach it to the first stop of a horizontal 2D move. The handle map has the position as an own key, but copySample clones the handle object as plain data and omits the prototype getter. The motion travels straight instead of following the authored cubic.
- evidence: read
- severity: low
- fix:
- size: line
- cause: data cloning omits inherited control fields
- confidence: sure

## A nested probe from a vector lerp can corrupt a face heading
- where: src/values/motion/patch.ts:469 (readKeys)
- scenario: Use face on a two-axis vec with a custom numeric member lerp that probes another subject, guarded against recursion. Give the other subject a stagger so it is at a different phase. If the probe runs on the second of the outer heading's three samples, the nested face read overwrites the first sample's array in key-face.ts. The outer heading then differences positions at unrelated phases and can point backward on a straight forward move. The heading's sample storage needs to be isolated across nested reads.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: function
- cause: shared mutable heading samples survive across callbacks
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 7 findings, files read: 3 -->
