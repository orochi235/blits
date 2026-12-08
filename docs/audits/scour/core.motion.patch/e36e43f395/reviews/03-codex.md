## Motion patches retain every distinct channel key for the lifetime of the module
- where: src/values/motion/motion.ts:80 (MotionPatch constructor)
- scenario: A long-lived editor creates and destroys motion patches for generated channel names, such as one channel per imported track ID. The module-level map retains every name and frozen writes array after all patches and mixes using it are gone. Retention should be scoped to live patches or bounded.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts
- size: function
- cause: unbounded strong interning cache
- confidence: sure

## An infinite tween duration silently produces a tween that never arrives
- where: src/values/motion/motion.ts:320 (TweenShape.ms)
- scenario: A caller converts a speed to duration by dividing travel by speed and accidentally gets Infinity at zero speed, either directly or from a per-subject callback. Every finite elapsed time divided by that duration yields progress 0, so the tween stays at its starting value indefinitely. The duration validator should reject the invalid duration.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: line
- cause: positive-only duration validation
- confidence: sure

## A spring with an implicit start can move toward a different sample of its target
- where: src/values/motion/motion.ts:195 (SpringShape constructor)
- scenario: A caller supplies only a per-subject `to` that samples a live input or draws a random destination. The same callback becomes both start and goal. Initialization calls it separately through `from` and `aim`, so the spring can start at 10 and pull toward 20 even though the omitted `from` is documented to start at the target at rest.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: independently resolving a shared start and target callback
- confidence: sure

## Reflecting glides can compute their destination and collisions from different bounds
- where: src/values/motion/motion.ts:258 (GlideShape.edges)
- scenario: A per-subject bounds callback samples a changing viewport. If it returns [0, 100] for `aim` and [0, 200] for `edges`, a glide from 90 with a free rest of 140 and full reflection aims for 60 but its stored walls let it coast toward 140. Both calculations should use the same bounds snapshot for the stretch.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts, src/values/motion/laws/stretch.ts, src/values/motion/laws/changes.ts
- size: design
- cause: resolving the bounds callback twice per stretch
- confidence: sure

## Reading an array-valued keyframe endpoint exposes the stored stop
- where: src/values/motion/patch.ts:345 (read)
- scenario: Call a vector keys patch's public `at` at its first phase and edit the returned array to use it as a working pose. The next read at the same phase returns the edited array, and later interpolation starts from the edited value. The fresh delta should be safe to edit without changing the built keyframes.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: endpoint read returns the stored value by reference
- confidence: sure

## Same-phase keyframes select different winners at the beginning and end
- where: src/values/motion/patch.ts:220 (locate)
- scenario: Append a correction for the same channel at phase 0, so the stops are (0, 10), (0, 20), (1, 30). The exact start returns 10, and the very next sample interpolates from 20. At the final phase an appended correction wins immediately. As with the CSS keyframes the API describes, the later declaration of the same channel at the same phase should win consistently.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: duplicate stops survive track construction
- confidence: sure

## Keyed retargets use endpoint travel in place of the interpolator's starting derivative
- where: src/values/motion/patch.ts:366 (read)
- scenario: A channel is moving when a caller cues a linear-eased `from: 'current'` keyframe with `lerpBy: () => (a, b, u) => a + (b - a) * u * u`. The interpolator starts with zero derivative, but the correction subtracts the full endpoint difference as if that derivative were linear. The new voice leaves at the inherited velocity minus the endpoint travel divided by the segment duration, and can initially go backward.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: assuming the lerp's starting derivative is its endpoint difference
- confidence: sure

## A keyed channel named __proto__ disappears from the returned delta
- where: src/values/motion/patch.ts:493 (readKeys)
- scenario: A data-driven kit and stop list use an own enumerable channel named `__proto__`, for example via a computed property. Track construction finds the property, but writing its numeric value into the fresh ordinary output object invokes the inherited setter, which ignores the number. The returned delta should have the named channel as its own property.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: function
- cause: assigning channel names through inherited object setters
- confidence: sure

## A patch's authoring kit can override interpolation supplied by the playing mix
- where: src/values/motion/patch.ts:149 (build)
- scenario: A keys patch names `{ x: sum() }` as its compatibility kit and omits `lerpBy`. Cue it in a mix that uses a same-kind channel with a customized `lerp`, such as `{ ...sum(), lerp: (a, b, u) => a + (b - a) * u * u }`. The compatibility check accepts it, but the built track captures the authoring kit's linear interpolation and returns 50 halfway from 0 to 100 instead of the playing mix's 25 promised by `KeysOptions.lerpBy`.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: treating a compatibility kit's lerp as a track override
- confidence: sure

## Sparse keyframes can pick up inherited values as stops
- where: src/values/motion/patch.ts:138 (build)
- scenario: A keys patch has a channel named `constructor` whose only stop is `{ at: 1, delta: { constructor: 100 } }`. An earlier stop that only sets `x` is incorrectly treated as also providing the inherited Object constructor for that channel. Early samples can return a function where the only supplied value was 100. A sparse delta contributes only its own channels.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: line
- cause: reading a sparse stop without checking property ownership
- confidence: sure

## The glide factory documents spring-back for edge modes that stop or reflect
- where: src/values/motion/motion.ts:363 (glide)
- scenario: A reader configures `edge: 'stop'` and starts within the bounds with enough speed to reach an edge. The factory documentation says a coast past an edge springs back, but the glide stops at the edge. A reflecting glide reverses there instead. The stated behavior should be qualified as the default edge mode.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: line
- cause: factory documentation describes only the default bounded law
- confidence: sure

## Files read

src/values/motion/motion.ts
src/values/motion/patch.ts

<!-- done: 11 findings, files read: 2 -->
