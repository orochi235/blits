## A canceled drag with `home` strands the spring where the pointer left it
- where: src/fling.ts:130 (rest)
- scenario: `fling(el, spring, s, { home: 0 })`; press, drag to 150, then the browser fires `pointercancel` (touch scrolling takes over), capture is lost, or the fling is torn down mid-drag. Each move's `hold` retargeted the spring to the held position, and `rest()` only pushes zero velocity, so the spring stays at 150 for good. `home` is "where a spring heads after release", and only `up` applies it. The spring should head home from rest, as a bounded glide springs back to its edge on the same path.
- evidence: read
- severity: medium
- size: function
- cause: `home` applied in `up` but not in `rest`
- confidence: sure

## Bounds that widen during an overscrolled catch make the subject jump with no pointer travel
- where: src/fling.ts:203 (follow)
- scenario: bounds `[0, 1000]`, give 120, subject caught at 1060 while springing back. `down` stores `from` = 1000 + unresist(60) ≈ 1218. More content loads and the bounds become `[0, 2000]`. The next event, even a `pointerup` at the same point, sees changed bounds, computes `aim` = 1218, now inside, and sets the subject to 1218: a 158-unit jump under a still pointer. When bounds disappear, the branch just above re-anchors to the held position to avoid exactly this; a change from one pair of bounds to another does not.
- evidence: read
- severity: medium
- size: function
- cause: inverse-resistance origin computed from old edges is reused with new ones
- confidence: sure

## With `give: 0`, a subject caught past an edge snaps to the edge on the first pixel of movement
- where: src/fling.ts:161 (down)
- scenario: a glide with the default spring edge, bounds `[0, 100]`, `give: 0`, is caught at 120 while springing back. `far` is forced to 0 when `give === 0`, so a 1px move outward gives `aim` 121 and `resist` 0, and the subject jumps from 120 to 100. A 1px inward move also jumps to 100. The doc says one caught farther out than `give` "stays put until the drag brings it back in", which is what happens with any positive `give`.
- evidence: read
- severity: low
- size: line
- cause: `give === 0` excluded from the far-out case
- confidence: sure

## Capturing the pointer on press takes clicks away from links and buttons inside the target
- where: src/fling.ts:174 (down)
- scenario: `fling(list, glide, s)` on a scrolling container holding links or buttons. Every primary press calls `target.setPointerCapture` at once, before any movement, so `pointerup` is retargeted to the container and browsers dispatch the following `click` there too. A plain tap on a child button then never reaches the button. Capture should wait until the pointer has moved as a drag, or the limit should be documented.
- evidence: read
- severity: medium
- size: design
- cause: capture taken on press instead of once a drag starts
- confidence: likely

## A vector track returns a scalar from `velocity()` before its first sample
- where: src/fling/track.ts:44 (track)
- scenario: `const t = track<number[]>(); const [x, y] = t.velocity();` typechecks, but `scalar` starts true, so `velocity()` returns `0` and destructuring throws a TypeError. After a sample and `clear()` the same call returns `[0, 0]`. Nothing at runtime tells an unsampled track its width, so the type or options need to carry it.
- evidence: read
- severity: low
- size: design
- cause: value kind defaults to scalar until a sample is added
- confidence: sure

## A tiny move at release revives a fling that had stopped for longer than `stop`
- where: src/fling/track.ts:73 (velocity)
- scenario: samples (30, 60), (40, 80), (50, 100), (60, 120), then the pointer sits still for 70 ms and shifts 1px as it lifts: `add(130, 121)`, `velocity(130)`. Stillness is measured only from the latest sample, which is 0 ms old, and the fast samples are still within `ms`, so the slope reads about 495 units/s. With the default `stop` of 40 the pointer had sat still too long to fling; the 1px in 70 ms is about 14 units/s. `fling`'s `up` adds this sample whenever the release position differs.
- evidence: read
- severity: low
- size: function
- cause: a gap longer than `stop` between samples does not end the earlier path
- confidence: likely

## `equal` rejects a typed-array copy with the same contents when the original is a view into a larger buffer
- where: src/testing/deep.ts:301 (equal)
- scenario: a patch's `state` returns `{ vel: pool.subarray(4, 8) }` on a fresh `Float32Array(8)`, and its `clone` returns `{ vel: s.vel.slice() }` (or `unpack` uses `Float32Array.from`). The copy is independent and holds the same values, but `equal` compares `byteOffset` and then the whole backing buffer, so it returns false and `checkPatch` reports "clone() gives a state unequal to the one it was given". The function's doc says typed arrays compare "by contents in order".
- evidence: read
- severity: low
- size: function
- cause: view comparison includes the offset and bytes outside the view
- confidence: likely

## Unrelated warnings about one voice suppress each other
- where: src/warn.ts:17 (warnOnce)
- scenario: a voice whose placement ends before it starts warns from `src/engine/time/place.ts:165`; the same voice's `within` ball later cuts off a nonzero weight signal, which warns from `src/engine/mix/signals/bound-check.ts:56`. Both pass the voice and omit `kind`, so both use `''` and the second, different problem is never printed. The doc promises one warning "for each object and warning kind", but the optional `kind` lets callers collide silently.
- evidence: read
- severity: low
- fix: src/warn.ts, src/engine/time/place.ts, src/engine/mix/signals/bound-check.ts
- size: line
- cause: default `kind` shared by different warnings
- confidence: sure

## Files read
src/fling.ts
src/fling/track.ts
src/refuse.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 8 findings, files read: 5 -->
