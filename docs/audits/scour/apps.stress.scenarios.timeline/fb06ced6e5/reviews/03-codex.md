## Bars for different clips overlap at the default size
- where: apps/stress/src/scenarios/timeline/view.ts:25 (draw)
- scenario: With 300 clips on a 600 px canvas, each clip gets a 2 px row but its bar is 8 px high and starts 4 px above its row. Staggered clips that are visible together can paint over each other and over neighboring inactive rows. Each bar should stay in its clip's row.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: minimum bar height exceeds row height
- confidence: sure

## A finite pose value compares equal to infinity
- where: apps/stress/src/scenarios/timeline/scenario.ts:22 (same)
- scenario: If one replay or the live run returns Infinity for a channel whose reference is finite, both the absolute difference and the scaled tolerance are Infinity. The comparison passes and the checker misses the mismatch. The same happens with opposite-signed infinities.
- evidence: read
- severity: low
- fix:
- size: line
- cause: relative tolerance applied to nonfinite values
- confidence: sure

## Canvas playback speed depends on the display refresh rate
- where: apps/stress/src/scenarios/timeline/scenario.ts:54 (step)
- scenario: The browser calls step once per animation frame. On a 120 Hz display, the timeline passes 2 seconds of synthetic timestamps to the mix each wall-clock second, so clips and shuttle moves play twice as fast. The canvas demo should sync from the frame timestamp under CLAUDE.md's clock rule. The headless scenario can still supply simulated timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: browser animation uses the headless frame clock
- confidence: sure

## A backward scrub can advance the playhead
- where: apps/stress/src/scenarios/timeline/script.ts:121 (act)
- scenario: While playing forward at 4x, a 30-frame scrub by -300 ms seeks back 10 ms per frame and then step syncs the still-playing mix, advancing roughly 66.7 ms. The mix moves forward during a backward scrub. CLAUDE.md calls for suspending sync during whole-mix scrubbing and rebasing on resume.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: design
- cause: playback sync continues during mix scrubbing
- confidence: sure

## Seeking twice can report an expected history miss as a failure
- where: apps/stress/src/scenarios/timeline/script.ts:47 (seek)
- scenario: After a long run reaches mix time 100,000 ms, history has dropped frames from before roughly 40,000 ms. Seek back to 55,000 ms and then to 30,000 ms. The second target is within 60,000 ms of the current time, but no frame remains there. The library correctly rejects it and the editor records a failure. The check should use the mix horizon, which accounts for frames already evicted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: history reach inferred from current time
- confidence: sure

## An immediate shuttle command can leave a reversal ramp active
- where: apps/stress/src/scenarios/timeline/script.ts:73 (direction)
- scenario: Start a 1,400 ms ramp from forward to reverse and issue a positive rate command 500 ms later. The reel is still moving forward at a fractional rate, so the matching sign skips the rate write. The earlier ramp continues into reverse after the command to play forward. An immediate shuttle command should set the reel rate and cancel the running ramp.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: instantaneous sign used as the commanded rate
- confidence: sure

## A new ramp request can leave the reel heading toward the old target
- where: apps/stress/src/scenarios/timeline/script.ts:98 (apply)
- scenario: Start a long ramp from +1 to -1 and request a positive ramp before the reel crosses zero. The current rate is positive, so only the mix speed ramp is updated and the reel still reverses. The new request should replace the reel ramp as well.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: instantaneous sign used as the ramp target
- confidence: sure

## The playhead marker can lag behind a mix seek
- where: apps/stress/src/scenarios/timeline/scenario.ts:145 (timeline draw callback)
- scenario: Seek the named mix through a debug control after step has sampled its tracer, then draw. Clip poses are pulled from the sought mix, while the marker uses the cached playhead from the previous step. Even the next step runs editor boundary checks against the stale position before it probes again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: playhead cached across mix controls
- confidence: sure

## Reference replays run at checkpoint-dependent frame rates
- where: apps/stress/src/scenarios/timeline/scenario.ts:80 (check)
- scenario: Two checkpoints 17 ms apart cause the nominal 60 fps reference to take two 8.5 ms steps. That reference reads and updates at nearly 118 fps in that interval, so the failure message misstates the cadence, and the nominal 120 fps run takes the same steps. Each reference should advance on its own fixed cadence with checkpoint reads aligned to the requested time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: checkpoint intervals divided into equal steps
- confidence: sure

## The canvas draw throws at large workload sizes
- where: apps/stress/src/scenarios/timeline/view.ts:15 (draw)
- scenario: Enter size 1,000 in the canvas demo to create 300,000 clips. Spreading the entire x column into Math.max can exceed the engine's function argument limit and abort drawing. The maximum should be computed with a bounded number of arguments.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded array spread into a function call
- confidence: likely

## The frozen tracer conflates preroll with the exact first frame
- where: apps/stress/src/scenarios/timeline/build.ts:88 (build)
- scenario: Jump the reel to a position less than one frame's travel from zero while reversing at 4x. The next sync can take it below zero before the editor checks the head again. The tracer freezes at zero, so check compares the preroll, where the clips have yet to start, with a fresh forward run exactly at zero, where the first clip can already contribute position and tint.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: design
- cause: frozen animation used as an unclamped clock reading
- confidence: likely

## Visible clips with negative positions can fall entirely off the canvas
- where: apps/stress/src/scenarios/timeline/view.ts:25 (draw)
- scenario: A generated clip with x0 near 0 and a displacement near -200 can reach x = -150 during its fully opaque interval. On an 800 px canvas with reach 1,260, its 60 px bar starts near -88 px and is completely clipped. The horizontal scale should account for the signed range that build produces.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: horizontal scale assumes nonnegative positions
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 12 findings, files read: 4 -->
