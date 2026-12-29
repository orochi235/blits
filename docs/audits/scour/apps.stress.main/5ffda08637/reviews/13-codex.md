## Crashed runs from another host are permanently exempt from retention
- where: apps/stress/src/dirs.ts:45 (active)
- scenario: Two workers use the same mounted directory through `--root`. One is killed during a capture, leaving its `.active` file behind. Even after the heartbeat is stale and more than five newer runs exist, pruning from the other worker treats the old marker as proof of liveness forever. Repeated worker losses leave unbounded captures in the shared root.
- evidence: read
- severity: medium
- fix: apps/stress/src/play.ts, apps/stress/src/run.ts
- size: design
- cause: remote process marker has no expiry
- confidence: sure

## Concurrent starts can retain a sixth expired run slot
- where: apps/stress/src/dirs.ts:68 (prune)
- scenario: A shared root has four expired idle captures. Two stress processes start idle together and both finish pruning before either claims its directory. Each reserves one slot against the same four old captures and both create their new directory. Six runs remain, including an expired capture that should have fallen out of the newest five.
- evidence: read
- severity: low
- fix: apps/stress/src/run.ts
- size: design
- cause: pruning and claiming are separate operations
- confidence: sure

## Canceling Restart can leave a committed edit unapplied
- where: apps/stress/src/main.ts:176 (edited)
- scenario: Edit the heatmap seed, then press the Restart button with the mouse. The input loses focus and commits its change while `restarting` is true. Drag off the button and release, so there is no button click. The input displays the new seed while the original run keeps playing and even loops with the old seed.
- evidence: read
- severity: low
- size: function
- cause: input change is discarded before click is confirmed
- confidence: sure

## Canvas tiling leaves the last row visibly incomplete
- where: apps/stress/src/paint.ts:47 (fillTiles)
- scenario: Draw the default 5,000-cell heatmap on a 700 by 400 canvas. The chosen grid is 94 columns by 54 rows. The last row draws only its first 18 cells and leaves the rest as a dark strip after the canvas clear. The helper promises to fill the supplied rectangle with the tiles.
- evidence: read
- severity: low
- size: design
- cause: rectangular layout reserves slots that are never painted
- confidence: sure

## Windowed playback can keep capture writes pending for the entire run
- where: apps/stress/src/play.ts:78 (play)
- scenario: Run kiosk with `--frames 100000 --window 100000`. From the header write through the first 99,999 frames there is no new record and the stream is below its high-water mark. Both awaits in the loop yield only to microtasks, so the file stream cannot process its asynchronous open or flush the header while the loop runs. A second process cannot read the live capture header during that time, and an open failure is discovered only after the workload finishes.
- evidence: read
- severity: medium
- fix: apps/stress/src/records.ts
- size: function
- cause: resolved drain promises do not yield to file I/O
- confidence: sure

## The cues size guard accepts workloads that exhaust memory during setup
- where: apps/stress/src/registry.ts:59 (scenarios)
- scenario: Enter size 1000 for Cues, a size the same picker supports for Feed, or use `stress cues --size 1000 --frames 1`. Validation accepts it, then `show` eagerly builds 500,000 cues with 48,000 Float64 levels each, requiring about 192 GB for levels alone before frame 0. The page or process can be killed by memory pressure instead of refusing a workload beyond its supported size.
- evidence: read
- severity: medium
- size: line
- cause: no size ceiling for quadratic cue-sheet allocation
- confidence: sure

## Browser loop boundaries depend on the display refresh rate
- where: apps/stress/src/main.ts:151 (tick)
- scenario: Play the default 600-frame Idle scenario on a 120 Hz display. The last frame is due at about 9,983 ms, and replacing the run clears the clock immediately. The next animation callback starts the new lap about 8.3 ms later, although the next simulated frame is due at 10,000 ms. The last frame loses half its display interval every lap. At lower refresh rates a fresh clock can instead discard steps that were already due for the next lap.
- evidence: read
- severity: low
- size: function
- cause: the run clock resets at the next callback instead of carrying the frame deadline across laps
- confidence: sure

## Files read

apps/stress/src/app.css
apps/stress/src/digest.ts
apps/stress/src/dirs.ts
apps/stress/src/flags.ts
apps/stress/src/main.ts
apps/stress/src/paint.ts
apps/stress/src/play.ts
apps/stress/src/records.ts
apps/stress/src/registry.ts
apps/stress/src/run.ts

<!-- done: 7 findings, files read: 10 -->
