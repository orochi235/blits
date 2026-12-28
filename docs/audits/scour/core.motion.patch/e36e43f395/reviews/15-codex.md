## A retarget on a paced Bézier can turn against its incoming velocity
- where: src/values/motion/key-bend.ts:87 (derivativeAt)
- scenario: Retarget a 2D position moving slowly in +x as it passes [0, 0] toward [100, 0], with an arrival handle in: [0, 50], linear easing, and pace: 'stop'. The departure control point is the base, so the cubic's first derivative in its parameter is zero. Playback inverts the first sampled length interval linearly, making the actual starting derivative zero as well. The bend subtracts the nonzero ideal arc-length tangent from pathStart, which can make the x velocity negative as the retarget starts. The same first-interval mismatch applies with pace: 'path'.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: the bend uses the ideal path's derivative instead of the sampled path's derivative
- confidence: sure

## Standalone array keyframes can miss their eased endpoint
- where: src/values/motion/patch.ts:156 (interpolate)
- scenario: Sample a standalone keys patch with a number[] channel that goes from [0] to [10, 20], with ease: { steps: 1, jump: 'start' } on the destination. At phase 0.5 the easing has already reached 1, but the result is [10] until the authored stop at phase 1. With the arrays reversed, the result can include an extra undefined. Interpolation at eased progress 1 should return the entire destination, as the prior evaluator in test/values/motion/keys.test.ts does.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: line
- cause: array interpolation uses the starting length even at eased progress 1
- confidence: sure

## Keyframe handles without a matching channel value disappear
- where: src/values/motion/patch.ts:226 (build)
- scenario: In a patch with position and opacity stops, put handles.position on an opacity-only middle stop while editing the position path. The handle is silently skipped and the path stays straight. Even a lerpBy override for position passes despite the option's documented rejection of any stop giving handles for that channel. A handle with no position on its stop should be refused rather than silently discarded.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: function
- cause: handles are inspected only after a matching stop value is found
- confidence: sure

## Editing a typed-array stop through patch.keys changes playback only for copies
- where: src/values/motion/patch.ts:580 (keys)
- scenario: Build a keys patch with a Uint8Array channel, then assign p.keys?.[0]?.delta.bytes to a local variable, check it is defined, and set bytes[0] = 9. KeyValue explicitly leaves typed arrays writable. Reading the original patch at the stop still gives the old byte, while reading a fresh { ...p } at the same stop gives 9. An engine that reads the public stop data also sees 9. Read-only stop data is meant to prevent this split.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: mutable buffer views are exposed in the public snapshot while playback keeps a second copy
- confidence: sure

## A jump-start custom lerp can send a retarget far outside its authored values
- where: src/values/motion/key-bend.ts:39 (startDerivative)
- scenario: Retarget a moving numeric opacity channel from 0.25 to 1 using lerpBy with (a, b, u) => u === 0 ? a : b, a discrete jump on the first positive phase. The three samples are 0.25, 1, 1, so the bend treats the jump as a slope of 11250 per unit of progress. Halfway through a one-second segment it subtracts roughly 1406 from the intended value 1. A finite bend cannot match speed across a jump, and the equivalent jump-start easing already skips bending.
- evidence: read
- severity: medium
- fix: src/values/motion/key-bend.ts
- size: function
- cause: finite differences mistake a custom lerp's jump for a continuous slope
- confidence: sure

## Symbol metadata inside a plain-object keyframe value is lost
- where: src/values/motion/patch.ts:554 (deepCopy)
- scenario: Key a string-named appearance channel with a plain object such as { fill: 'red', [themeToken]: 'accent' }, where themeToken is a symbol used by the renderer to identify a theme color. A standalone sample, even exactly at the authored stop, silently drops the token. The symbol belongs to the value of a valid channel, and the engine's plain-object copy used when folding preserves enumerable symbol fields.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: function
- cause: the stop copier only enumerates string fields in plain-object values
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 6 findings, files read: 3 -->
