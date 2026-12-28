## A copied keyframe patch can reevaluate channel options and play a different curve
- where: src/values/motion/patch.ts:617 (given)
- scenario: Construct the class-options patch from test/values/motion/keys.test.ts with wait = 50, then set the options instance's wait to 0 and sample the original and its first spread copy at phase 0.4. The original still holds x at 0, while the copy uses the new delay and produces x = 50. A copy that carries the same fields should preserve the built patch's channel choices.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bound option callbacks keep live state and are reevaluated when a copy builds
- confidence: sure

## Keyframe paths turn quaternion channels into component-wise vectors
- where: src/values/motion/patch.ts:380 (read)
- scenario: A pose keys both a position and a quaternion from identity [0,0,0,1] to a half turn [0,0,1,0], with pace: 'path' for the position and quat() in its kit. The rotation track takes the same path branch, bypasses quat's lerp, and at phase 0.5 emits [0,0,0.5,0.5] before folding. The channel's quaternion interpolation should still govern rotation, including when a caller enables positional pacing on the same patch.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: path eligibility checks array shape alone and overrides channel interpolation
- confidence: sure

## A retarget through a cropped remap jumps on its first frame
- where: src/values/motion/key-segment.ts:123 (segment)
- scenario: Take a current x of 20, then cue a linear 100 ms keyed retarget to 100 with remap window [50, 100]. The first read starts at source phase 0.5. The segment anchors the captured 20 at source phase 0, so the first read is 60. It should read 20 at the start of the window. This is the pending behavior in docs/decisions.md and docs/TODO.md.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/engine/fold/contribution.ts
- size: design
- cause: captured base is hard-coded to source phase zero
- confidence: sure

## Velocity matching emits values a numeric replacement channel never produces
- where: src/values/motion/key-bend.ts:110 (bendKey)
- scenario: Use last<0 | 1>() on a mode channel and probe across a change from 0 to 1 in consecutive frames. Replace it with a 100 ms keys voice that starts from current and keys mode 0 at the end. The stock replacement lerp returns 1 in the first half. Its sampled derivative is zero, so the bend adds a positive fraction to 1 from the previous change. The mix exposes a value outside the declared 0 | 1 modes. The same arithmetic can corrupt packed color values on the last<number>({ lerp: mixHex }) channel used in test/values/motion/keys.test.ts.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/engine/fold/contribution.ts
- size: design
- cause: number representation is treated as a continuous velocity domain
- confidence: sure

## Velocity matching bends a clamped path using a departure speed it never has
- where: src/values/motion/key-bend.ts:88 (derivativeAt)
- scenario: Retarget a moving 2D position with pace: 'stop', a curved arrival such as [10, 0] with an in handle [0, 10], and the supported piecewise-linear easing { linear: [0, -0.25, 1] }. The negative initial easing holds the curved span at its base because distance lookup clamps to zero. Velocity matching still subtracts the nonzero path tangent times the negative easing slope. The actual outgoing velocity is the inherited velocity plus this extra correction, instead of matching the inherited velocity.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/values/motion/key-path.ts
- size: function
- cause: chain rule uses the positive-side path derivative while the easing leaves into the clamp
- confidence: sure

## A class-backed face configuration loses its channel names
- where: src/values/motion/patch.ts:621 (given)
- scenario: Pass a face object from a class with prototype getters returning the constant names 'r' and 'p' for channel and along, following a normal two-stop p track. The object satisfies KeyFace structurally and its getters are stable. Spreading it into the snapshot drops both names, and keys throws because the face appears to follow itself at undefined. It should follow p and write r just as the equivalent object literal does.
- evidence: read
- severity: low
- fix:
- size: line
- cause: object spread snapshots own fields instead of the documented options
- confidence: sure

## Sampling a retarget derivative can overwrite the current interpolated value
- where: src/values/motion/patch.ts:397 (read)
- scenario: Give a moving vector channel a custom lerp that writes its linear interpolation into one reusable array and returns it. On the first interior read of a from: 'current' segment, read obtains the right value at the requested phase, then derivativeAt calls the same lerp at 0, 0.0001 and 0.0002. Those calls overwrite the requested value with the last near-start sample. The derivative also comes out zero because its three array references point to the final sample. The channel contract does not require a lerp to allocate a fresh result.
- evidence: read
- severity: medium
- fix: src/values/motion/key-bend.ts
- size: function
- cause: interpolation and derivative samples are kept across calls without owning the returned arrays
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 7 findings, files read: 3 -->
