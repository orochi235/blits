## Reading a peak with shared dependencies can take billions of signal evaluations
- where: src/engine/mix/signals/signals.ts:230 (peak)
- scenario: Take the two level signals and 30 rounds of paired peaks built in the shared-dependencies test in test/engine/mix/inert-signals.test.ts. Use its top peak as the weight as shown in that test, then probe the part while the voice contributes. The dependency checks visit the small graph once, but sampling the weight expands both branches at every level and calls the leaf levels over a billion times for one subject. The test only checks inertness and never samples this graph. A read of shared built-in, stateless signals should finish without expanding the graph into a tree.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: design
- cause: peak recursively evaluates each incoming edge to a shared subtree
- confidence: sure

## A forward-playing mix can sleep before a retained retarget
- where: src/engine/mix/signals/rests.ts:174 (still)
- scenario: Use the state-kept seek from test/values/motion/landed.test.ts. A 100 ms tween lands at 10, is retargeted to 20 at voice time 500, then plays beyond that retarget. Seek the voice to 300 with `state: 'keep'`, leave its rate positive, and sync and probe before voice time 500. The earlier stretch is settled, so the permanent landing check succeeds and the mix can report inert. A ticker can then stop before the retained retarget, even though forward playback should reach it and move the pose to 20.
- evidence: read
- severity: medium
- fix: src/values/motion/landing.ts
- size: function
- cause: permanent landing checks the current stretch without checking for later retained stretches
- confidence: sure

## A subject numbered by another voice loses its pre-dispatch GPU landing estimate
- where: src/engine/mix/signals/rests.ts:266 (landed)
- scenario: Cue the same 100 ms tween on a CPU mix and a GPU mix with the same numeric channel. Probe a shared subject in the CPU mix, and register it on the GPU mix before its first dispatch. At GPU voice time 16, the known run is evaluated with `frameOf`, which has no GPU meeting yet and returns NaN. The GPU fallback skips the subject because the CPU mix already numbered it. The GPU handle gives `landsIn` as 0 instead of the remaining 84 ms, and still reports `landed` as false after 100 ms until the GPU dispatches. Registration supplies the subject's delay even before dispatch.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: known motion runs use only confirmed GPU meetings while unnumbered runs use registered delays
- confidence: sure

## Files read

src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts

<!-- done: 3 findings, files read: 3 -->
