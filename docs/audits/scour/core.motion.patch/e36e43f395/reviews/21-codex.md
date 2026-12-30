## Whole-path pacing loses overshoot at repeated endpoint positions
- where: src/values/motion/key-segment.ts:168 (place)
- scenario: Use `pace: 'path'` and an overshooting ease such as `easeOutBack` on a track with successive positions [0, 0], [10, 0], [10, 0], with no handles. The repeated final position adds zero length. While the easing is above 1, `place` sends it to the last zero-length span, so the subject holds at x=10. Removing the repeated position makes the same path overshoot past x=10. A repeated start position likewise suppresses undershoot with an easing that goes below zero.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: length lookup extrapolates on zero-length endpoint spans
- confidence: sure

## A partial kit can make a built-in property name crash path construction
- where: src/values/motion/patch.ts:305 (build)
- scenario: Use the computed `['__proto__']` channel pattern from test/values/motion/keys.test.ts with two vector stops, `pace: 'path'`, and a partial patch kit containing only an opacity channel. The kit lookup finds Object.prototype, so `plainPath` tries to call its nonexistent `lerp`. The absent kit entry should leave the vector eligible for standalone pacing and defer to the mix's actual channel at cue time. The cue-side kit check also mistakes this inherited property for a declaration.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts
- size: line
- cause: partial kit lookup accepts an inherited property as a channel
- confidence: sure

## Path pacing replaces a custom curved lerp that agrees at five sampled points
- where: src/values/motion/patch.ts:381 (plainPath)
- scenario: As in the changed vector interpolation test in test/engine/fold/channels.test.ts, customize a vector channel's lerp. For an ornamental wave from [0, 0] to [80, 0], add `8 * Math.sin(2 * Math.PI * ((4 * u) % 1))` to the linear y coordinate. With `pace: 'path'`, the wave is zero at all five probes, so it is replaced by a straight line and y is 0 at u=1/16 instead of 8. Channels that do not interpolate along plain axes are supposed to be left to their lerp.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: finite sampling is treated as proof of plain-axis interpolation
- confidence: sure

## Reusing a host dependency array changes an existing function patch's requirements
- where: src/values/motion/patch.ts:90 (patch)
- scenario: Use a mutable `reads = ['gain']` array to build a function patch whose sampler reads `setting.host.gain`. Reuse the array for a second patch by changing its entry to `'bias'`. The first patch now refuses to cue on a host that provides gain but no bias, even though its sampler and actual dependencies are unchanged. Its declaration should retain the original dependency, as the factory already does for `writes`.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the factory retains the caller's dependency array by reference
- confidence: sure

## A replacement stop list hides an orphan handle from validation
- where: src/values/motion/patch.ts:252 (build)
- scenario: Spread a keys patch and replace its stop list with one whose stop keys position but has an own non-enumerable handle for an unkeyed vector channel. The copied patch silently ignores the orphan. Passing the same list to `keys()` throws because its snapshot makes every own handle name enumerable before validation. Both paths should check every own handle name for a matching value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: validation uses enumerability while the constructor snapshots all own names
- confidence: sure

## Keyframe interpolation detaches a custom channel method from its receiver
- where: src/values/motion/patch.ts:509 (read)
- scenario: Supply a channel with a method `lerp(a, b, u) { return a + (b - a) * u ** this.exponent; }` and `exponent = 2`, along with the channel's merge. For stops 0 and 100, calling the channel method directly at u=0.5 gives 25. A keys patch using the channel through its kit throws at that same phase because the sampler calls the saved method as a bare function. Mix playback extracts that method too, so it also loses the receiver.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: channel methods are stored and invoked as unbound callbacks
- confidence: sure

## Files read
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 6 findings, files read: 2 -->
