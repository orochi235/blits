## Keyed samples drop symbol properties inside plain-object channel values
- where: src/values/motion/patch.ts:554 (deepCopy)
- scenario: Give a last-value channel a plain object with a typed, enumerable symbol field, for example a symbol-keyed tag on a style descriptor. The first keyframe sample has already lost the tag because the stop snapshot copies only Object.entries. The channel name itself is an ordinary string, and the nested tag should survive copying just like a string field.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: line
- cause: string-only enumeration of payload fields
- confidence: sure

## keys can pass null to a lerp whose declared arguments exclude null
- where: src/values/motion/patch.ts:390 (read)
- scenario: Define a channel value as { x: number } | null, key null at phase 0 and { x: 10 } at phase 1, and give lerpBy a callback that reads a.x and b.x. Both stops and the callback typecheck because KeyLerps strips null from its arguments. Sampling phase 0.5 calls the callback with a = null and throws. The callback's declared input needs to include the values the reader passes.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: KeyLerps removes null from valid stop values
- confidence: sure

## The last interpolated array stays reachable after its mix is discarded
- where: src/values/motion/patch.ts:405 (lastRead)
- scenario: Read a stock vector interpolation and discard the mix. If no later key track is read, the module-level lastRead slot still holds the interpolated array, even though its voice and scratch are gone. The value is only needed while evaluating the current track.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: function
- cause: process-wide scratch marker holds a strong reference
- confidence: sure

## A curved paced retarget subtracts velocity the sampler never has
- where: src/values/motion/key-bend.ts:87 (derivativeAt)
- scenario: Retarget a moving 2D subject along a path with pace: 'stop' or 'path' and an incoming handle on its first destination, as in test/values/motion/key-path.test.ts. The rebuilt cubic has its first control point at the base. Within the first arc-length table interval, paramAt maps distance linearly to the cubic parameter, so the sampled position initially moves quadratically and has zero starting derivative. The bend subtracts pathStart's nonzero length-scaled tangent anyway. With linear easing the resulting derivative is the subject's old velocity minus that tangent divided by the easing span, which can initially send the subject backward.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: ideal arc-length tangent differs from the sampled curve's derivative
- confidence: sure

## A retarget can start moving an axis that had zero velocity
- where: src/values/motion/key-bend.ts:119 (bendKey)
- scenario: Move a 2D position horizontally for several probes, then retarget from current to a point above it with linear easing. slopeFor supplies the measured x rate and undefined for y because y stayed fixed. bendKey leaves the new y lerp untouched, so the first segment immediately picks up vertical velocity even though the incoming velocity was entirely horizontal.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/values/motion/key-bend.ts
- size: function
- cause: unchanged numeric axes are encoded as unknown slopes
- confidence: sure

## A class-backed face setting loses its channel names during snapshotting
- where: src/values/motion/patch.ts:621 (given)
- scenario: Supply a face object whose stable class getters return channel = 'heading' and along = 'position'. It satisfies KeyFace, but spreading the object drops both prototype getters. keys then passes an empty face object to checkFace, which rejects the missing channel names. Reading the known settings by name would produce the same heading as the equivalent literal.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: line
- cause: spreading settings drops prototype getters
- confidence: sure

## Retarget bending can produce a number outside the packed RGB range
- where: src/values/motion/key-bend.ts:110 (bendKey)
- scenario: Use the last<number>({ lerp: mixHex }) color channel from test/values/motion/keys.test.ts. Probe black and then white on consecutive frames, stop the old voice, and cue a from-current keys retarget whose destination is also white. mixHex correctly holds white, so the sampled outgoing derivative is zero. The numeric bend then adds a positive multiple of the black-to-white packed-integer difference to 0xffffff, producing an out-of-range color that the replacement channel can pass through. Packed colors need either a bend in color coordinates or their own unbent interpolation.
- evidence: read
- severity: medium
- fix: src/values/motion/key-bend.ts, src/engine/fold/contribution.ts
- size: design
- cause: any numeric encoding is treated as a linear coordinate
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 7 findings, files read: 3 -->
