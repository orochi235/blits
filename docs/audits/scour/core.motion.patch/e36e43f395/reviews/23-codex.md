## A stationary first or last span absorbs whole-path overshoot
- where: src/values/motion/key-segment.ts:167 (place)
- scenario: Give a vector track `pace: 'path'`, stops [0, 0], [10, 0], [10, 0], and an overshooting easing such as `easeOutBack`. When the easing exceeds 1, placement picks the final zero-length span and holds x at 10. The path should extend along the last moving span's tangent by the remaining eased distance. A repeated first stop similarly absorbs undershoot.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: distance lookup selects stationary endpoint spans
- confidence: sure

## Paced paths can replace a nonlinear channel lerp with a straight line
- where: src/values/motion/patch.ts:382 (plainPath)
- scenario: Use a custom two-axis channel lerp that interpolates x linearly and adds `Math.sin(4 * Math.PI * u)` to the interpolated y, as for a small weave between waypoints. Give it stops [0, 0] and [8, 0] and enable `pace: 'path'` for the patch's plain-axis tracks. This lerp agrees with a straight line at every sampled fraction within the tolerance. At phase 0.125 the paced track returns [1, 0], dropping the lerp's y offset of 1. A track with this lerp should be passed over by pace.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: five lerp samples are treated as proof of linearity
- confidence: sure

## Sampling a face can overwrite the position it follows
- where: src/values/motion/patch.ts:596 (readKeys)
- scenario: Sample the faced patch from the test "takes a heading from a lerp that reuses its result" in test/values/motion/key-face.test.ts at phase 0.5. The position lerp writes [0, 5] into its reusable result, and the delta keeps that array. The face then calls the same lerp near 0.5 to compute its tangent and overwrites the array before the delta is copied or folded. The angle remains 90, as the test checks, but the position should still be [0, 5]. Two vector tracks using one reusable-result lerp can likewise both report the second track's value.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: borrowed lerp results survive subsequent track callbacks
- confidence: sure

## A partial kit can make a valid paced channel throw because its name exists on Object.prototype
- where: src/values/motion/patch.ts:308 (build)
- scenario: Build a patch with a numeric `x` and a vector channel named `__proto__` defined with computed keys in two stop deltas. Supply the partial patch kit `{ x: sum() }` and `pace: 'path'`. The omitted vector channel resolves to Object.prototype through the kit lookup, so `plainPath` attempts to call its nonexistent `lerp`. The omitted channel should use the standalone vector path and later be checked against the receiving mix's actual channel.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: line
- cause: channel lookup accepts inherited kit properties
- confidence: sure

## A copied patch can silently discard an orphan handle that keys rejects
- where: src/values/motion/patch.ts:252 (build)
- scenario: Copy a keys patch with a replacement stop list containing a handle for a vector channel at a stop that keys only another channel. Define the handle as a non-enumerable own property, like the hidden channel covered by the own-property tests. Constructing the patch directly through `keys` exposes the handle during snapshotting and throws. Sampling or cueing the copy takes the raw replacement list, so validation skips the handle and the patch plays without it. The handle requires a value at its stop in either form.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: line
- cause: handle validation enumerates fewer own properties than snapshotting
- confidence: sure

## Files read

src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 5 findings, files read: 2 -->
