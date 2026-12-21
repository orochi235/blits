## With `give: 0`, a subject caught past an edge snaps to the edge on the first pixel of drag and is then flung by that jump
- where: src/fling.ts:198 (down, `far`/`from`), applied in `follow`
- scenario: glide with `bounds: [0, 1000]` and the default spring edge, `fling(el, g, s, { give: 0 })`. The glide overshoots and is pressed at 1080 (t=0). `far` is forced to 0 when `give === 0`, and `unresist(80, 0)` is 0, so `from` becomes 1000. A `pointermove` of +1 px at t=16 sets the subject to 1000, an 80-unit jump. The track holds (0, 1080), (16, 1000), so a release there pushes about -5000 units/s and the glide coasts some 1600 units into the content, though the pointer moved 1 px the other way. The doc comment says a subject caught farther out than `give` "stays put until the drag brings it back in"; with any positive `give` it does, through `far`.
- evidence: read
- severity: medium
- fix: src/fling.ts, test/fling.test.ts
- size: function
- cause: give 0 is excluded from the caught-past-reach case, so the drag origin is the edge rather than the held position
- confidence: sure

## Bounds that grow during a drag make a subject caught past the old edge jump, and the jump counts as release velocity
- where: src/fling.ts:229 (follow)
- scenario: bounds `[0, 1000]`, `give` 120, subject springing back and pressed at 1060. `from` is stored as 1000 + unresist(60) ≈ 1218, an origin that only means 1060 under the old edge. More content loads while it is held and `bounds(subject)` now answers `[0, 2000]`. The next move of +1 px sets the subject to about 1219 instead of 1061, a 158-unit jump. That position goes into the track, so letting go soon after flings at thousands of units a second. A `pointerup` with no movement at all also moves it from 1060 to 1218. `follow` rebases the origin to the held position when the bounds disappear, for exactly this reason, but not when they only change.
- evidence: read
- severity: medium
- fix: src/fling.ts, test/fling.test.ts
- size: function
- cause: inverse-resistance origin not recomputed when the edges it was derived from change
- confidence: sure

## A canceled or torn-down drag never sends a spring to `home`
- where: src/fling.ts:152 (rest)
- scenario: `fling(el, spring, s, { home: 0 })` on a touch screen. The user drags to 80 and the browser takes the gesture for scrolling, firing `pointercancel` (or `lostpointercapture` fires, or the returned function is called mid-drag). `hold` has already retargeted the spring to 80, and `rest()` only pushes a zero velocity, so the spring stays at 80 for good. `up` calls `motion.to(subject, opts.home)` before its push. `home` is documented as where a spring heads after release, and a cancel as letting go at rest, which should mean zero velocity and then home, as a glide let go past its edge by a cancel still springs back.
- evidence: read
- severity: medium
- fix: src/fling.ts, test/fling.test.ts
- size: line
- cause: two release paths, only one applies `home`
- confidence: likely

## A subject caught just inside the reach of `give` barely follows an inward drag, while one caught just past it follows 1:1
- where: src/fling.ts:37 (unresist), used in `down`
- scenario: bounds `[0, 1000]`, `give` 120, a hard fling caught at 1118 of its overshoot. `unresist(118, 120)` puts the origin about 12,870 px past the edge, so dragging 200 px back inward moves the subject by a few hundredths of a unit, and reaching the edge takes about 12,870 px of drag. Caught at 1119 instead, the `far` branch applies and the same 200 px drag brings it straight to the edge at 1000. Caught at 1110 it still takes 2,400 px. The subject appears stuck under the finger.
- evidence: read
- severity: low
- fix: src/fling.ts, test/fling.test.ts
- size: design
- cause: the inverse of the resistance curve diverges near `give`, and the direct inward path starts only at 0.99 of it
- confidence: sure

## `sharedIn` reports state that shares a class or a configurable library function as sharing mutable state
- where: src/testing/deep.ts:371 (mutableCallable) and src/testing/deep.ts:378 (partsOf)
- scenario: a patch whose `state` is `() => ({ ease: easeBackOut, t: 0 })`, with d3-ease's function, which carries an `overshoot` method as an own property, or `() => ({ Type: Float32Array })`, or a user's class with any method. The first is refused because an own property of the function is writable. The others are refused because `partsOf` walks into the constructor's `prototype`, which is an ordinary unfrozen object reached from both states. `checkPatch` then reports "state() hands every subject the same state.ease, so they share state" (or `state.Type.prototype`), and `clone() shares …` for a correct `clone`. Nothing the patch does changes either. A plain function reference passes, so a correct patch fails its library's `toEqual([])` test only because of which function or class it names.
- evidence: read
- severity: low
- fix: src/testing/deep.ts, test/values/motion/testing-deep.test.ts
- size: function
- cause: methods and prototypes on a callable treated as mutable per-record data
- confidence: likely

## Two different warnings about one voice collapse into one, as `warnOnce` defaults every kind to the same key
- where: src/warn.ts:17 (warnOnce)
- scenario: a voice whose placement ends before it starts is warned about from `src/engine/time/place.ts:165`, with the voice as `about` and no `kind`. If the same voice also has a weight signal that reads above 0 outside its `within` ball, `src/engine/mix/signals/bound-check.ts:56` calls `warnOnce(voice, …)`, also with no `kind`. Both land on kind `''`, so whichever comes second is never printed, and the developer is not told about that mistake. `kind` exists to keep these apart, but it is optional and these callers leave it out.
- evidence: read
- severity: low
- fix: src/warn.ts, src/engine/time/place.ts, src/engine/mix/signals/bound-check.ts
- size: line
- cause: optional dedupe kind defaulting to one shared key
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts
src/refuse.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 6 findings, files read: 5 -->
