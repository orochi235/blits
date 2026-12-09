## A steep continuous easing disables velocity matching when retargeting
- where: src/values/motion/easing/easing.ts:121 (startSlope)
- scenario: Retarget a keyframed transition using the custom easing `u => Math.min(1, 2000 * u)` on its first segment. This continuous fast rise has a finite initial slope of 2000, but the sample at 0.000001 is 0.002, so the code reports infinity and the retarget skips the velocity-matching bend. The equivalent piecewise-linear easing supplies the finite slope and gets the bend.
- evidence: read
- severity: low
- size: function
- cause: a single sample threshold conflates steep slopes with jumps
- confidence: sure

## An owner can accept a custom remap that runs its children backward
- where: src/values/motion/easing/remap.ts:58 (sampledForward)
- scenario: Use a 1000 ms owner window and a custom linear-interpolation callback through the points (0, 0), (0.5004, 0.5008), (0.5008, 0.5005), and (1, 1). Both interior points lie between the validation samples at 0.5 and 0.501953125, whose outputs are increasing. The owner accepts the callback and its child clock drops from 500.8 to 500.5 ms, breaking the monotonicity assumed by the inverse used to schedule child starts and ends. The equivalent packed linear easing is refused.
- evidence: read
- severity: low
- size: design
- cause: fixed-grid validation misses turns between samples
- confidence: sure

## A stepped owner remap reports motion while its child clock is still held
- where: src/values/motion/easing/remap.ts:119 (childSpeed)
- scenario: Give an owner a [0, 1000] window with `curve: { steps: 2 }` and start a child keyframed transition with `from: 'current'` while the owner's time is 499.95 ms. The child clock is still at 0 and has zero local speed. The samples straddle the jump and give `slopeFor` a clock multiplier of 2500, so prior movement can produce a velocity-matching bend on a clock that is still held. The leaf-remap velocity path recognizes steps and returns zero.
- evidence: read
- severity: medium
- size: function
- cause: clock slope samples across a known discontinuity
- confidence: sure

## Linear easing jumps register as large tween velocities before the jump
- where: src/values/motion/easing/tweened.ts:55 (eased)
- scenario: Tween from 0 to 100 over 1000 ms with `ease: { linear: [0, [0, 0.5], [1, 0.5], 1] }` and read the tween at 499.95 ms. Its value is still 0 and its local velocity is zero, but the two samples cross the jump and return about 500000 units/s. A following motion that takes that velocity starts with a large spurious impulse. The remap slope samplers likewise cross jumps represented by two linear stops.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts, src/values/motion/easing/tweened.ts, src/values/motion/easing/velocity.ts, src/values/motion/easing/remap.ts
- size: design
- cause: finite differences cross duplicate-position linear stops
- confidence: sure

## A nested motion read can turn off velocity for the outer tween
- where: src/values/motion/easing/tweened.ts:14 (sloped)
- scenario: Use a custom easing that reads a separate, already-running linear tween and uses its value as a lookup for the easing output. During the outer tween's `read`, `left` calls that easing before the outer velocity check. The inner tween's read ends with `sloped(false)`, causing the outer read to return zero velocity even on a rising part of the easing. The outer read's velocity mode should survive the inner read.
- evidence: read
- severity: low
- fix: src/values/motion/easing/tweened.ts, src/values/motion/motions.ts
- size: function
- cause: a nested read clears the shared velocity flag
- confidence: sure

## An explicit function-patch read can throw before the voice meets its subject
- where: src/values/motion/easing/velocity.ts:103 (fnRead)
- scenario: Cue a function patch with `state: () => ({ x: 0 })`, an `at` callback returning `{ x: setting.state.x }`, and a velocity callback. Call `handle.read(subject, 0)` before the first probe meets the subject. Explicit time bypasses the frame lookup and `fnRead` calls `at` with undefined state. The handle's documented answer before meeting the subject is undefined.
- evidence: read
- severity: medium
- size: function
- cause: explicit reads bypass the subject record check
- confidence: sure

## A function-patch read can overwrite the live data kept by a callback
- where: src/values/motion/easing/velocity.ts:107 (fnRead)
- scenario: A patch's `at` stores the current sample in a mutable object from `setting.keep` and its velocity callback uses that object, as in the shared-read-state test. After a live probe creates the entry, an explicit `read(subject, futureTime)` writes the future sample into the live entry, so a later live step that uses the previous sample sees the future sample. Both callbacks in the read should share a read-local copy of the existing entry.
- evidence: read
- severity: medium
- size: function
- cause: existing keep values are returned by live reference
- confidence: sure

## Creating a new wave with edited options reuses the previous wave's plan
- where: src/values/motion/easing/wave.ts:63 (planOf)
- scenario: Make a wave with a typed options object containing `depth: { x: 2 }`, change its depth to 4, and call `wave(1000, opts)` again. At the sine peak, the new patch still returns 2. Reusing mutable options to build a new patch should capture the depth supplied at the new construction.
- evidence: read
- severity: low
- size: function
- cause: wave plan cache is keyed by mutable options identity
- confidence: sure

## A wave callback throws when reused as the callback of a function patch
- where: src/values/motion/easing/wave.ts:104 (at)
- scenario: Wrap a wave in a function patch using `patch(p.duration, p.at, { writes: p.writes })`. This typechecks, but probing the new patch calls the wave callback with a receiver that has no `wave` field. It passes undefined to `planOf` and throws when accessing the depth. In the absence of override options the callback should use the plan it captured.
- evidence: read
- severity: low
- size: line
- cause: callback assumes every receiver carries wave metadata
- confidence: sure

## A function patch loses handle and tagged velocity reads while sharing subject records
- where: src/values/motion/easing/velocity.ts:79 (fnRead)
- scenario: With lanes and subject sharing enabled, cue a stateless function patch with a velocity callback on a numeric sum channel, without naming subjects or setting a stagger. Probe a subject during the first few frames and call `handle.read(subject)`. The patch has already contributed, but its sample is in the sharing voice's per-slot stamps and deltas, with no entry in `voice.subjects`. `frameOf` returns NaN on the CPU and `fnRead` returns undefined. Tagged velocity then skips the same voice. The reading should work during sharing just as it does after unsharing.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/engine/voice/records/everyone.ts
- size: function
- cause: latest-frame lookup omits shared subject records
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 10 findings, files read: 5 -->
