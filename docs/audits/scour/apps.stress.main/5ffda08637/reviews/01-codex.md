## Browser playback owns a clock that bypasses mix playback controls
- where: apps/stress/src/main.ts:98 (tick)
- scenario: Open a stress demo with ?panel and pause or seek its mix → the page keeps feeding scheduled workload and advancing its own frame counter from requestAnimationFrame timestamps. The demo's playback position should follow the mix clock.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenario.ts, apps/stress/src/registry.ts
- size: design
- cause: independent browser playback clock
- confidence: sure

## Invalid controls can strand the current scenario at its last frame
- where: apps/stress/src/main.ts:117 (tick)
- scenario: Clear the required seed while idle runs and leave it empty through frame 599 → the automatic restart refuses the invalid value, while every subsequent callback reaches the restart again without stepping. The prior scenario should keep running with its last accepted settings.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: automatic replay reads unaccepted form state
- confidence: sure

## A refused scenario change leaves the active picker and size out of sync
- where: apps/stress/src/main.ts:42 (start)
- scenario: Clear the required seed while heatmap runs at size 5, then pick kiosk → the picker returns to heatmap but the size stays at 72. Correcting the seed now starts a 72,000-cell heatmap instead of the prior 5,000-cell one.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: partial rollback of picker changes
- confidence: sure

## The stress canvas shrinks when the page needs to scroll
- where: apps/stress/src/app.css:78 (canvas)
- scenario: Open the page in a short landscape viewport where the controls, canvas and blurb together exceed the root height → the canvas flex item shrinks below its declared height to accommodate the other content. The pane should scroll while preserving the canvas height.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: default flex shrink on canvas
- confidence: sure

## Finite readings can produce invalid grid colors
- where: apps/stress/src/grid.ts:43 (drawGrid)
- scenario: Draw readings of -1e308 and 1e308 → the range width overflows to Infinity, and the high endpoint computes Infinity / Infinity. Canvas rejects rgb(NaN NaN NaN) and retains the preceding fill, so both endpoints can appear black.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: overflowing range normalization
- confidence: sure

## The first mix on a panel-enabled page is built before panel history is installed
- where: apps/stress/src/main.ts:17 (panel initialization)
- scenario: Open ?s=idle&panel and try to seek backward before restarting → start(true) creates idle synchronously while the panel import is pending. The panel installs its history default only for subsequent mixes, so the first idle mix is listed but cannot scrub backward like the one made after Restart.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: asynchronous panel setup races initial mix creation
- confidence: sure

## An oversized kiosk duration can prevent browser replay from ever restarting
- where: apps/stress/src/main.ts:62 (start)
- scenario: Enter kiosk size 1e304 → the numeric control has no max and kiosk builds a fixed-size wall, but its duration calculation overflows to Infinity. The browser accepts the run with an unreachable restart frame, while the CLI rejects the same duration.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: browser skips playable duration validation
- confidence: sure

## Pruning can delete regular files in a custom output root
- where: apps/stress/src/dirs.ts:35 (prune)
- scenario: Keep a regular file named 2026-12-01-000000-idle-s1-1 in a custom root alongside four newer idle run directories, and start idle more than ten minutes after the file was modified → prune recursively removes the file even though it is not a run directory.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: retention matches names without checking directory type
- confidence: sure

## An actively running benchmark can age out before its next heartbeat
- where: apps/stress/src/play.ts:77 (play)
- scenario: Run a workload with at least 50,000 frames and a step/read cost over 600 ms per frame, then start another run of the same scenario after four newer claims exist → this run can pass ten minutes without touching its directory because heartbeats are 1,000 frames apart. Prune can remove the live directory and the next heartbeat or findings write then fails.
- evidence: read
- severity: low
- fix: apps/stress/src/dirs.ts, apps/stress/src/run.ts
- size: design
- cause: liveness measured by frame cadence instead of elapsed time
- confidence: sure

## A blank seed is silently treated as seed zero
- where: apps/stress/src/flags.ts:31 (RULES.seed)
- scenario: Run idle with --seed "" after shell expansion of an unset variable → Number("") is 0, so the benchmark silently uses seed zero instead of rejecting the missing numeric value. Whitespace-only values behave the same way.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: numeric coercion accepts blank strings
- confidence: sure

## A teardown error can replace the benchmark's primary failure
- where: apps/stress/src/run.ts:78 (run)
- scenario: A registered scenario throws in step and then throws while releasing resources in close → the finally block throws the cleanup error in place of the workload error. The stream-end branch already preserves the workload error, and scenario teardown should preserve it too.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: exception from scenario cleanup escapes finally
- confidence: sure

## Digest reports an empty or headerless capture as a successful summary
- where: apps/stress/src/digest.ts:21 (digest)
- scenario: Digest a run interrupted after frames.jsonl was created but before its header was flushed → a zero-byte capture produces the same records 0 summary as a valid header-only capture. A malformed first line is also discarded without validation, so the command can succeed when no valid capture header exists.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: unconditional first-line discard
- confidence: sure

## Browser demos skip the required blur settle and focus resume
- where: apps/stress/src/main.ts:93 (tick)
- scenario: Run heatmap and move focus to another window → the page has no focus lifecycle and continues stepping whenever the browser issues animation callbacks. When callbacks are suspended, the next callback catches up and resets its host baseline without settling voices before suspension or fading them back on return.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenario.ts
- size: design
- cause: browser loop omits the demo focus lifecycle
- confidence: sure

## Files read

apps/stress/src/app.css
apps/stress/src/digest.ts
apps/stress/src/dirs.ts
apps/stress/src/flags.ts
apps/stress/src/grid.ts
apps/stress/src/main.ts
apps/stress/src/play.ts
apps/stress/src/registry.ts
apps/stress/src/run.ts
apps/stress/src/scenario.ts
<!-- done: 13 findings, files read: 10 -->
