## The pure spring sampler can skip the first settling window of a damped spring
- where: src/values/motion/laws/solve.ts:190 (landing)
- scenario: Use `solveSpring({ from: [0], to: [0], velocity: [70], stiffness: 4900, damping: 0.14, settle: 1 })`. At 22.44 ms its displacement is about 0.9984 and its speed is below 0.1, so both are within settle. At the solver's 22 and 23 ms samples the speed magnitude is above 2. The energy bound has already fallen to zero and the 1 ms minimum step skips the window. Sampling at 22.44 ms reports a moving spring even though the first settling time has passed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fixed time steps across a non-monotone settle predicate
- confidence: sure

## A duration callback can make a live change discard a stretch still needed by history
- where: src/values/motion/laws/changes.ts:363 (commit)
- scenario: Probe a tween at its initial value 0 on a mix with history. Queue a set to 20 at voice time 100. When the tween releases that set, have its duration callback probe a second mix that has a moving patch and no history, on a subject not yet read in its current frame. The nested fold sets the shared horizon to Infinity. The outer commit then takes the fast path in insert and overwrites the initial stretch. Reading the outer tween at voice time 50 now returns 20 instead of the retained value 0.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/mix/aside.ts
- size: function
- cause: nested reads overwrite the outer retention horizon
- confidence: sure

## A write booked before cueing can outrank a sleeping write at wake
- where: src/values/motion/laws/chain.ts:50 (wakeOrder)
- scenario: Before cueing a tween, set its subject to 10 at voice time 0. Sync an empty mix, read inert, cue the tween on it, then set that subject to 20 without an explicit time. At the next sync the cue starts and the sleeping set is retimed to voice time 0. The live queue compares the booked write's NaN frame with the wake frame, falls through to the tie-breaker, and inserts the sleeping set before the booked set. A wake-frame probe reads 10, while a projection to the wake frame applies the sleeping set last and reads 20.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: NaN frame bypasses chronological ordering
- confidence: likely

## Seeking back before a sleeping write woke can leave its set visible
- where: src/values/motion/laws/changes.ts:229 (cut)
- scenario: On a mix with history and tape, hold a settled tween's voice at rate 0 while the mix clock advances. At mix time 100, read inert as true and call `p.set(a, 20)` on a subject whose value is 0. Sync to 200 and probe so the set lands at the same voice time the voice held at 100. A historical projection of 100 excludes the set using its wake frame, but seeking to 100 keeps the landed stretch because cut only checks the authoring frame. The next live probe can show 20 at the pre-wake position.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/time/transport/doze.ts
- size: design
- cause: rewind treats the authoring frame as the release frame
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/stretch.ts

<!-- done: 4 findings, files read: 5 -->
