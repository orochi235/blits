## A velocity callback that omits a channel named constructor throws
- where: src/values/motion/easing/velocity.ts:199 (fnRead)
- scenario: Name a numeric kit channel `constructor`, have a function patch write it with `{ constructor: 10 }`, and have its velocity callback return an empty object to omit its rate. A handle read or a tagged velocity query picks up the inherited Object constructor as the rate and throws at `rate.map`. An omitted rate should leave the read undefined.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inherited property mistaken for a supplied rate
- confidence: sure

## Current-frame velocity reads lose a subject frozen at its start during reverse playback
- where: src/values/motion/easing/velocity.ts:149 (fnRead)
- scenario: Cue the test suite's tagged 1000 ms ramp for two subjects with stagger delays of 0 and 100 ms and `freeze: 'before'`. Probe both at 200 ms and reverse the handle, as in the test for the backward start edge. At 301 ms the later subject's raw time is -1 and its probe shows the held value of 0 while the earlier subject is still playing. Its explicit `read(subject, -1)` reports the held value and zero velocity, while its current-frame read and tagged query return undefined because `frameOf` rejects the negative raw time before the read applies the freeze.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: current-frame lookup discards time before freeze handling
- confidence: sure

## A backward square wave can jump on different frames on CPU and GPU
- where: src/values/motion/easing/wave.ts:84 (cycleAt)
- scenario: Use a 100 ms square wave with depth 1, `cycles: -1`, and `phase: 0.3`. At 80 ms the trace plan places the jump at cycle -0.5. On CPU, wrapping -0.8 before adding 0.3 yields 0.49999999999999994, so the wave still reads +1 at the jump. The GPU runner's f32 arithmetic gives 0.5 and reads -1. The same discontinuity should select the same branch at its scheduled time.
- evidence: read
- severity: low
- fix: src/gpu/runners/wave.ts, src/engine/trace/trace-plan.ts
- size: function
- cause: wrapped cycle arithmetic rounds across the midpoint differently
- confidence: sure

## An explicit read of a frozen first frame asks for velocity in a nonexistent pass
- where: src/values/motion/easing/velocity.ts:168 (fnRead)
- scenario: Give a finite function patch a velocity callback that returns an x rate in pass 0 and omits x in other passes. Play it backward with `freeze: 'before'` and call `read(subject, -1)` while the handle is live. The shown frame is phase 0 in pass 0, but the seam branch treats that clamped phase as a loop crossing, calls velocity at phase 1 in pass -1, and returns undefined instead of the held value with zero velocity. The same read at 0 uses pass 0 and returns the held result.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: seam detection uses the clamped phase of a frozen frame
- confidence: sure

## A backward loop seam can use the new pass's cached derivative for the previous pass
- where: src/values/motion/easing/velocity.ts:195 (fnRead)
- scenario: Adapt the velocity test that stores a derivative in `setting.keep`: for a 1000 ms quadratic ramp, have `at(u)` store `200 * u` and return `100 * u * u`, then have `velocity` return the cached derivative. At elapsed 1000 in an endless backward loop, the read correctly shows value 0 from the new pass. It calls velocity at phase 1 of the previous pass but hands it the derivative that `at(0)` stored, so it reports 0 rather than 200 in voice time. Away from the seam the same callbacks agree.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seam changes phase and pass without preparing the callback context for that sample
- confidence: sure

<!-- A broad documentation search inadvertently returned archived audit excerpts. The findings above were traced from the frozen source and tests. -->

## Files read

src/values/motion/easing/remap.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 5 findings, files read: 3 -->
