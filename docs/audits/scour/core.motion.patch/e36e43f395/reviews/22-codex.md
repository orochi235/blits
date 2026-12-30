## Whole-path easing loses overshoot when a path ends with a hold
- where: src/values/motion/key-segment.ts:168 (place)
- scenario: With `pace: 'path'`, use stops [0, 0] → [100, 0] → [100, 0] at phases 0, 0.5, and 1 and an ease-out-back curve. Eased progress above 1 selects the final zero-length span and returns [100, 0]. The same curve overshoots when the redundant last point is absent. The eased excess should extend the last moving span's tangent. A duplicate first point likewise swallows undershoot.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: out-of-range length search can select a stationary span
- confidence: sure

## Mutating the input reads array changes a patch's host dependencies
- where: src/values/motion/patch.ts:90 (patch)
- scenario: Create a patch whose evaluator uses `setting.host.speed` and pass a mutable `reads = ['speed']`, then clear that array to reuse it when building another patch. The first patch still reads speed but now declares zero dependencies, so cue validation and history input capture no longer see speed.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: line
- cause: retained caller-owned dependency array
- confidence: sure

## A pixel-snapping channel can be mistaken for a straight-axis path
- where: src/values/motion/patch.ts:381 (plainPath)
- scenario: Use a custom 2D position channel that rounds the interpolated axes to integer pixels. Key [0, 0] and [100, 0] with `pace: 'path'`. Every probe at quarters lands on an integer, so the track is classified as linear and bypasses the channel's lerp. At phase 0.123 the patch emits [12.3, 0] instead of the channel's [12, 0]. The documented pacing rule should leave this channel to its own lerp.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: finite probes treated as a guarantee of linear interpolation
- confidence: sure

## An omitted partial-kit entry can resolve to an inherited method
- where: src/values/motion/patch.ts:305 (build)
- scenario: Use a numeric-vector channel named `toString`, key it at two distinct phases, and set `pace: 'path'` while supplying a partial patch kit that declares only a different channel. The stored kit has no own `toString`, yet build treats `Object.prototype.toString` as its channel and plainPath tries to call its nonexistent lerp. The omitted entry should behave like any other channel the patch kit does not declare.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: line
- cause: inherited property used as a channel
- confidence: sure

## A custom straight-axis channel cannot use an arrival handle on a single retarget destination
- where: src/values/motion/patch.ts:377 (plainPath)
- scenario: Define a custom 2D position channel whose lerp linearly interpolates each axis. Give `keys` one stop at phase 1 with an `in` handle, and cue it with `from: 'current'` so the current position supplies the start. The standard vector channel accepts this and curves into the target. The custom channel throws at construction if supplied in the patch kit, or at cue if supplied only in the mix kit. Its lerp is straight, but the compatibility check rejects it without considering the base-to-destination span that will actually travel.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/values/motion/key-bend.ts
- size: design
- cause: path eligibility requires two authored stops
- confidence: sure

## Files read

src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 5 findings, files read: 2 -->
