## Timeline playback slows down when the browser drops frames
- where: apps/stress/src/scenarios/timeline/scenario.ts:54 (step)
- scenario: In the browser, a 120 Hz display advances the mix by 16.67 ms per callback, so 1× plays at about 2× wall-clock speed. A drop to 30 Hz instead halves playback speed. The demo should sync to the browser frame timestamp so the mix owns elapsed playback time, while the command-line runner can supply deterministic timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: synthetic clock derived from browser callback count
- confidence: sure

## Timeline scrubs continue playing between seek positions
- where: apps/stress/src/scenarios/timeline/scenario.ts:53 (step)
- scenario: A scrub of roughly −300 ms over 30 frames at 1× asks for about −10 ms per frame, then the unconditional sync advances around 16.67 ms in the same frame. The playhead can move forward during a backward scrub. The repository requires withholding sync during a whole-mix scrub and rebasing on resume.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/script.ts
- size: design
- cause: scrub seeks layered on top of ongoing playback
- confidence: sure

## The timeline viewport can throw when drawing a large clip set
- where: apps/stress/src/scenarios/timeline/view.ts:15 (draw)
- scenario: Enter a stress size of 500 on a JS engine with a call-argument limit below 150,001, such as typical Chromium configurations. Spreading the 150,000 clip positions into Math.max throws a RangeError, so the browser callback never schedules the next frame. The drawing pass should find the maximum without expanding the array into arguments.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded argument spread
- confidence: sure

## Increasing stress size to 3 can eliminate all active clips
- where: apps/stress/src/scenarios/timeline/build.ts:103 (build)
- scenario: Size 3 gives each 2,000 ms scene 30 clips. Even if every clip takes the 400 ms minimum and plays at its 3× limit, a 50% stagger requires at least (29 × 0.5 + 1) × 400 / 3, or 2,066.7 ms. No clip opts into closer overlap and every clip has the default weak priority. The scene's default instant spill skips all of them, so increasing the stress size produces empty scenes instead of more animating layers.
- evidence: read
- severity: high
- fix:
- size: design
- cause: fixed scene budget with bounded speedup and instant spill
- confidence: sure

## The checkpoint playhead collapses all negative reel times to zero
- where: apps/stress/src/scenarios/timeline/build.ts:75 (build)
- scenario: While reversing near the beginning, an editor mix-time seek forward by several seconds can move the reel below zero before the next frame's head guard runs. The tracer freezes at its first key and returns zero for the negative reel time, so the checkpoint is compared with a fresh reel at zero, where the first clip can already contribute a nonzero x. The checkpoint should use the reel's elapsed clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clamped tracer substituted for owner elapsed time
- confidence: sure

## Rewinding can cause valid history limits to be reported as seek failures
- where: apps/stress/src/scenarios/timeline/script.ts:47 (seek)
- scenario: After mix time reaches 75,000 ms, history has a floor of at least 15,000 ms. Seek back to 30,000 ms, then let the editor draw a backward seek to 10,000 ms. The generator allows it and the exception is recorded as a blits failure because 10,000 is within 60,000 ms of the current time. The documented horizon still excludes that target. Both target selection and failure classification should use the retained horizon.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek range computed from current time instead of history horizon
- confidence: sure

## A forward shuttle command can leave a reverse ramp running
- where: apps/stress/src/scenarios/timeline/script.ts:73 (direction)
- scenario: Start a +1 to −1 reel ramp lasting 1,400 mix ms at mix speed 1×. Thirty frames later, issue a +1 rate command. The instantaneous reel rate is still positive, so direction skips its write and the existing ramp later turns the reel backward despite the newer command. A positive ramp command during the same interval also leaves the obsolete reverse target in place.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: instantaneous rate sign used as the commanded direction
- confidence: sure

## The checkpoint comparison treats overflow as agreement
- where: apps/stress/src/scenarios/timeline/scenario.ts:21 (same)
- scenario: If a faulty live read returns Infinity for a clip x while the fresh references return 400, the distance and the relative tolerance both evaluate to Infinity, so the checker accepts the mismatch. Nonfinite results should bypass the finite tolerance calculation.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: relative tolerance has no finite-value guard
- confidence: sure

## Clip motion can disappear beyond the left edge
- where: apps/stress/src/scenarios/timeline/view.ts:25 (draw)
- scenario: The clip generator can send a fully visible clip from x near zero toward x = −190. On a wide canvas, projecting an in-flight x such as −150 through the positive-only horizontal scale puts its whole 60 px bar left of the canvas even though its opacity and tint are still visible. The viewport should include the generated negative positions.
- evidence: read
- severity: low
- fix:
- size: function
- cause: horizontal projection covers only nonnegative clip positions
- confidence: sure

## Timeline playback keeps editing after the window loses focus
- where: apps/stress/src/scenarios/timeline/scenario.ts:52 (step)
- scenario: Put another window in front while the browser still delivers animation callbacks. Timeline keeps syncing and can issue scheduled seeks and shuttle edits while it is unfocused. The repository's focus behavior stops the demo clock while unfocused and rebases on return. This seek-back demo needs the focus loop's `settle: false` path to preserve its tape.
- evidence: read
- severity: low
- fix: apps/stress/src/main.ts
- size: design
- cause: browser step runs without a focus-aware pause
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 10 findings, files read: 4 -->
