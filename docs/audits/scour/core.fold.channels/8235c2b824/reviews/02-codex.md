## Resetting a reused pose array can erase the patch's input
- where: src/engine/fold/fold.ts:324 (foldWith)
- scenario: With lanes disabled and a `vec(2, sum())` position channel, cue a patch that returns the subject's position. Pass a separate output object that initially shares the subject's position array `[8, 3]`, as when starting from a shallow copy. The fold resets the shared array to `[0, 0]` before invoking the patch, so the patch reads zeros and the output is wrong. The patch should read the original position.
- evidence: read
- severity: medium
- size: function
- cause: pose-local alias check assumes exclusive ownership
- confidence: sure

## A bounded mixed vector compares equivalent angles to its unclamped rest
- where: src/engine/fold/fold.ts:54 (restsAt)
- scenario: Give an `angle()` channel bounds `[10, 720]` and make `vec([heading, mul({ bounds: [10, 720] })])`. The empty pose is `[10, 10]`. Three full-weight voices writing `[130, 1]`, `[120, 1]` and `[120, 1]` produce `[370, 10]`, the same heading and scale. The direct comparison fails on the full turn, then the mixed-vector comparison uses the original rest `[0, 1]` and reports that the pose is away from rest.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts, src/engine/fold/vec/members.ts
- size: function
- cause: geometric comparison drops the clamped rest
- confidence: sure

## Fade at rest can discard a bounded contribution that still changes the pose
- where: src/engine/fold/fold.ts:37 (restsAt)
- scenario: With lanes disabled, use `sum({ bounds: [1, 10] })` and play two full-weight voices on it. One holds 3. Ask the other to fade at rest while its patch is heading toward 0. When that patch reaches 1, the rest test treats 1 as neutral because it is the clamped empty pose. The voice stops contributing and the mix emits 3 instead of 4. The voice's raw additive rest is 0, and its contribution at 1 still changes the stacked pose.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/fold/contribution.ts
- size: function
- cause: raw contribution and final pose share a clamped rest test
- confidence: sure

## A vector with a customized axis lerp still qualifies for stock GPU interpolation
- where: src/engine/fold/channels.ts:112 (numericOf)
- scenario: Make `vec(2, axis)` with `axis = sum()`, then set `axis.lerp = (a, b, u) => a + (b - a) * u * u` before building the mix. Cue linear keys from `[0, 0]` to `[8, 8]` on that channel. The CPU vector calls the new axis lerp and gives `[2, 2]` at halfway. The stock check compares the vector wrapper's lerp and the member's fold callbacks, so the GPU still accepts the keys as stock and gives `[4, 4]`. It should use the custom interpolation or leave those keys on the CPU.
- evidence: read
- severity: medium
- size: function
- cause: stock interpolation checks omit member lerps
- confidence: sure

## Files read
src/engine/fold/channels.ts
src/engine/fold/fold.ts
<!-- done: 4 findings, files read: 2 -->
