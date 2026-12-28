## A paced Bézier retarget subtracts a starting velocity the sampler never produces
- where: src/values/motion/key-bend.ts:84 (derivativeAt)
- scenario: Retarget a moving `vec(2)` from its current position to a later key with an incoming Bézier handle and `pace: 'stop'`. For example, start at [0, 0], end at [10, 0], and give the end an in handle of [-5, 0]. The replacement base has no out handle, so the first control point equals the base. The sampled length table maps the first small interval linearly to the Bézier parameter, so position initially changes quadratically and its starting derivative is zero. The bend subtracts the nonzero ideal arc-length derivative returned by `pathStart`. With a linear ease and an incoming velocity of 10 units per second over a one-second segment, the result starts at zero instead of continuing at 10 units per second.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: analytic arc-length derivative paired with sampled length inversion
- confidence: sure

## Handles on a partial keyframe silently disappear when it omits their channel
- where: src/values/motion/patch.ts:226 (build)
- scenario: In a pose with position `p` and opacity `alpha`, key `p` at 0 and 1 and give the middle frame `delta: { alpha: 0.5 }` and `handles: { p: { out: [0, 5] } }`. This typechecks and the patch keeps the handle in its public keys, but `build` skips the middle frame before looking at the handle. The caller sees straight motion with no indication that the handle has no point to attach to. A handle with no keyed value should be refused, as other handles that cannot act are.
- evidence: read
- severity: low
- fix:
- size: function
- cause: handle validation runs only after finding a stop value
- confidence: sure

## A paced retarget can face away from its motion after the first stop
- where: src/values/motion/patch.ts:469 (readKeys)
- scenario: Cue a `from: 'current'` patch with `pace: 'path'` and `face` over a horizontal track after the subject was moving vertically. For a base [0, 0] and later points [10, 0] and [20, 0], the vertical bend spans the full patch. At phase 0.75, beyond the first later stop, its vertical component is still changing as the subject returns to the track. The face read gets the unbent path and reports due east, though this part should face along the retarget's trajectory.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts, src/values/motion/key-bend.ts
- size: design
- cause: heading calculation omits the velocity bend
- confidence: sure

## A nullable keyframe channel passes null to a lerp typed to receive a value
- where: src/values/motion/patch.ts:390 (read)
- scenario: Key a channel typed `string | null` from `null` to `"ready"` and give it `lerpBy: () => (a, b, u) => u < 0.5 ? a.toUpperCase() : b`. The callback type promises strings because `KeyLerps` removes null, but `build` retains null as a stop and `read` passes it to the callback. A sample at 0.25 throws. The lerp type should require the callback to handle null if it can receive a null stop.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: lerp input typing strips an admitted stop value
- confidence: sure

## Function patches call options methods with the wrong receiver
- where: src/values/motion/patch.ts:76 (patch)
- scenario: Give `patch()` an options instance with `writes = ['x'] as const`, a private `#initial = 4`, and `state() { return { x: this.#initial }; }`. This satisfies the state initializer type. The factory stores the unbound method on the patch and the engine invokes it as `voice.patch.state(subject)`. The first subject read throws a private-field brand error instead of initializing its state from the supplied options.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: options methods copied without binding
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 5 findings, files read: 3 -->
