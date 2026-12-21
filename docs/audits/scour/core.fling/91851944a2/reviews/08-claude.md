## A bounds change during a drag is measured as pointer velocity, so a near-still release flings
- where: src/fling.ts:215 (fling, `follow`)
- scenario: Glide with live `bounds` `[0, 1000]`, default `give`, subject held at 900 with recent samples near 900 in the track. Content or layout resizes so the bounds become `[0, 600]`, and the pointer moves 1 px and releases. `follow` places the subject at about 600 + resist(301, 120), roughly 670, and adds that as an ordinary sample after the one at 900. `path.velocity` then reads a jump of about -230 units in one event interval, thousands of units per second, and `up` pushes it, so the content shoots toward the far end. It should launch at the pointer's velocity, near 0. If the bounds change is noticed on an event where the pointer did not move, `held` jumps with no sample added, and the next moving event records the same jump. Nothing clears or shifts `path` when the edges change.
- evidence: read
- severity: medium
- fix: src/fling.ts, test/fling.test.ts
- size: function
- cause: velocity samples span a discontinuity caused by changed bounds
- confidence: sure

## A canceled drag never sends a spring to its `home`, leaving it stranded where it was held
- where: src/fling.ts:147 (fling, `rest`)
- scenario: `fling(el, spring, subject, { home: 0 })` on a sheet or card. The user drags it 80 px and the browser takes the touch over for a pan (`pointercancel`), or the capture is lost. Every move ran `hold`, which retargeted the spring to the held position; `rest` pushes zero but never calls `motion.to(subject, opts.home)`. The spring stays at 80 indefinitely. The same drag ended by `pointerup` goes home. `home` is documented as "Where a spring heads after release", and letting go "at rest" describes the velocity, not the target, so a canceled drag should also return home, with zero velocity.
- evidence: read
- severity: medium
- fix: src/fling.ts, test/fling.test.ts
- size: line
- cause: home applied only on the pointerup path
- confidence: likely

## Dropping a subject mid-drag, then moving or tearing down the fling, re-creates its motion state
- where: src/fling.ts:152 (fling, `rest`; also `hold` at line 133)
- scenario: An item is removed while it is being dragged: `mix.drop(subject); off();`, or `bind(...).drop()` before the fling's remover. `drop` forgets the patch's run for the subject. `off()` calls `rest()`, which unconditionally calls `motion.push(subject, zero)`; `Motions.change` calls `slot(subject)`, which numbers the subject again and queues a pending change. The patch then holds the removed subject and its run again, so items removed this way accumulate on a shared patch. A `pointermove` between the two calls also queues a `set`, so if the subject is cued again it starts at the dragged position rather than at `from`. `down` checks `motion.read(subject) === undefined`, but `follow`, `up` and `rest` do not. They should end the drag without writing to a subject the motion no longer knows.
- evidence: read
- severity: medium
- fix: src/fling.ts, test/fling.test.ts
- size: function
- cause: only the press checks that the motion still knows the subject
- confidence: sure

## `checkPatch` reports a state that refers to a class or generator function as sharing mutable state
- where: src/testing/deep.ts:337 (callableData), used by `partsOf` and `sharedIn`
- scenario: A patch has `state: () => ({ Kind: Foo, n: 0 })`, where `class Foo { bar() {} }`, and `clone: (s) => ({ ...s })`. `callableData` skips `prototype` only when its sole own key is `constructor`, so any class with a method yields its prototype. `partsOf` walks into it, the prototype is not frozen, and `sharedIn` returns `state.Kind.prototype`. `checkPatch` then says that `state()` hands every subject the same `state.Kind.prototype` and that `clone()` shares it. A class with no methods passes. A generator function is also flagged: its prototype has no own keys, so the `length === 1` test fails, and the property is writable, so `mutableCallable` is true. No clone can satisfy the check, because `equal` compares functions by identity and refuses a different function. The standard prototype of a class or generator should not count as the state's mutable data.
- evidence: read
- severity: low
- fix: src/testing/deep.ts, test/values/motion/testing-deep.test.ts
- size: function
- cause: default prototype recognized only for functions without methods
- confidence: sure

## `warnOnce`'s default kind lets one warning silence an unrelated one about the same object
- where: src/warn.ts:17 (warnOnce)
- scenario: `warnOnce` promises one warning "for each object and warning kind", but `kind` defaults to `''` and two different warnings about a voice omit it: the placement warning in src/engine/time/place.ts:165 and the `within` cutoff warning in src/engine/mix/signals/bound-check.ts:56. A voice whose placement ends before it starts and whose weight signal is above 0 outside its `within` ball prints only whichever is found first. The author never hears about the other while the first stays unfixed in that run. Each should print once.
- evidence: read
- severity: low
- fix: src/warn.ts, src/engine/time/place.ts, src/engine/mix/signals/bound-check.ts
- size: line
- cause: optional warning kind with a shared default
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts
src/refuse.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 5 findings, files read: 5 -->
