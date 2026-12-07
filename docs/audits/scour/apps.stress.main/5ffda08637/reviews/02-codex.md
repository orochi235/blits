## Pruning can delete a run after a fresh heartbeat
- where: apps/stress/src/dirs.ts:39 (prune)
- scenario: A long-running benchmark outside the four newest entries has a heartbeat older than ten minutes when a second process stats its directory. The benchmark touches the directory before the second process reaches rmSync. The second process still deletes the active run based on the old stat. Active runs should retain their output directory.
- evidence: read
- severity: medium
- fix: apps/stress/src/play.ts, apps/stress/src/run.ts
- size: design
- cause: deletion based on an unsynchronized heartbeat snapshot
- confidence: sure

## Pruning can remove a regular file from a custom output root
- where: apps/stress/src/dirs.ts:35 (prune)
- scenario: A shared --root contains a regular file named 2026-12-01-120000-idle-s1-1 with an old mtime, plus four newer matching runs. Starting idle unlinks the file even though retention is documented for run directories.
- evidence: read
- severity: low
- fix:
- size: line
- cause: filename match without a directory check
- confidence: sure

## An empty CLI seed silently becomes zero
- where: apps/stress/src/flags.ts:31 (RULES.seed)
- scenario: A shell command passes --seed "$SEED" with SEED unset or empty. Number('') yields zero and the CLI starts a run with seed zero. An empty required seed should be rejected, as it is by the browser seed input.
- evidence: read
- severity: low
- fix:
- size: line
- cause: numeric coercion of empty input
- confidence: sure

## Finite readings can overflow the fallback grid's grayscale calculation
- where: apps/stress/src/grid.ts:43 (drawGrid)
- scenario: A fallback reading buffer contains -1e308 and 1e308. The range span overflows to Infinity and the high sample divides Infinity by Infinity. Assigning the resulting rgb(NaN NaN NaN) is ignored by the canvas, so the cell inherits the preceding fill instead of drawing white.
- evidence: read
- severity: low
- fix:
- size: function
- cause: overflow in range normalization
- confidence: sure

## A failed run can digest as an ordinary successful sample
- where: apps/stress/src/digest.ts:21 (digest)
- scenario: The runner's step-3 failure case flushes three records from an advertised ten-frame run and writes no findings.json. Digest prints the three records and their quantiles without flagging the incomplete run. An empty frames.jsonl similarly reports zero records. The summary should identify incomplete data so users can distinguish it from a finished benchmark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: discarding the header and ignoring run completion
- confidence: sure

## Reported run durations can outlive their directory heartbeat
- where: apps/stress/src/play.ts:76 (play)
- scenario: A costly workload averages over 600 ms per step in a run whose heartbeat interval is 1,000 frames. Its directory ages past ten minutes between touches. If enough same-scenario runs start afterward, pruning can delete its output while it is still working. Heartbeat freshness should be governed by elapsed time and run liveness.
- evidence: read
- severity: medium
- fix: apps/stress/src/dirs.ts, apps/stress/src/run.ts
- size: design
- cause: frame-count heartbeat paired with a wall-time expiry
- confidence: sure

## The browser demo advances on a clock outside blits
- where: apps/stress/src/main.ts:97 (tick)
- scenario: On returning to a backgrounded tab, the browser computes elapsed playback time from startedAt, advances at most four synthetic steps, and rewrites startedAt to drop the gap. Each scenario syncs from its frame index instead of receiving the animation callback's now. This runs the demo on a separate clock and bypasses the mix clock and the documented blur and rebase behavior in CLAUDE.md.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenario.ts, apps/stress/src/scenarios/idle.ts, apps/stress/src/scenarios/heatmap/scenario.ts, apps/stress/src/scenarios/feed/scenario.ts, apps/stress/src/scenarios/timeline/scenario.ts, apps/stress/src/scenarios/cues/scenario.ts, apps/stress/src/scenarios/kiosk/scenario.ts, apps/stress/src/scenarios/rig/scenario.ts, apps/stress/src/scenarios/deck/scenario.ts
- size: design
- cause: browser playback coupled to the synthetic benchmark clock
- confidence: sure

## The runner's browser demos do not consistently support panel scrubbing
- where: apps/stress/src/main.ts:16 (panel setup)
- scenario: Open ?s=idle&panel and try to seek backward through the looping demo. The runner mounts the panel over a named mix created without history, against CLAUDE.md's requirement to give demo mixes a tape so the panel can seek. The same missing history affects other directly constructed demo mixes.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/idle.ts, apps/stress/src/scenarios/heatmap/scenario.ts, apps/stress/src/scenarios/feed/scenario.ts, apps/stress/src/scenarios/cues/scenario.ts, apps/stress/src/scenarios/kiosk/scenario.ts, apps/stress/src/scenarios/rig/scenario.ts
- size: design
- cause: mounting the panel on benchmark mixes without demo history
- confidence: sure

## Invalid edits can leave the old demo frozen at its next restart
- where: apps/stress/src/main.ts:117 (tick)
- scenario: While idle runs, clear the required seed field and commit the edit. start refuses the edit and promises to keep the old run. When the old run finishes, tick retries start with the invalid form values on every due callback, and the final pose stays frozen. Automatic replay should use the last successfully applied configuration.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: automatic replay reads uncommitted or rejected form state
- confidence: sure

## A rejected scenario switch can silently resize the previous demo
- where: apps/stress/src/main.ts:42 (start)
- scenario: With heatmap running at size 5 and an invalid seed, switch to feed. start replaces the size with 1 before validation, then restores the picker to heatmap alone. Correcting the seed starts heatmap at size 1 even though the user never applied that size to heatmap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: applying the candidate scenario size before validation
- confidence: sure

## The browser plays kiosk sizes that the CLI rejects as unplayable
- where: apps/stress/src/main.ts:62 (start)
- scenario: Set kiosk size to 50000000000. The browser's number input accepts it and kiosk creation has fixed subject counts, so playback starts with 10800000000000000 frames. The frame counter eventually cannot increment past 2^53. The CLI rejects the same default count through playable, which the browser should also check before replacing the active run.
- evidence: read
- severity: low
- fix:
- size: function
- cause: missing validation of derived frame count in browser setup
- confidence: sure

## The browser refuses sub-0.1 workload sizes that the CLI accepts
- where: apps/stress/src/main.ts:48 (start)
- scenario: Try the kiosk workload at size 0.05, the size exercised by its tests. The CLI derives a valid 10,800-frame run, but the page rejects the same workload because its size input has min=0.1.
- evidence: read
- severity: low
- fix: apps/stress/index.html, apps/stress/src/flags.ts
- size: function
- cause: different size validation rules across entry points
- confidence: sure

## Window aggregation can exhaust memory before the output cap helps
- where: apps/stress/src/play.ts:48 (play)
- scenario: Run idle with a large accepted frame count and --window equal to that count. The runner retains two timing samples per frame and sorts the entire arrays before emitting its first window. A billion-frame window can exhaust the heap with almost nothing written to frames.jsonl. The runner should bound the sample storage or reject unsupported window sizes.
- evidence: read
- severity: medium
- fix: apps/stress/src/flags.ts, apps/stress/src/run.ts
- size: design
- cause: unchecked window size determines retained samples
- confidence: sure

## The synchronous check contract prevents done handlers from running during final checks
- where: apps/stress/src/scenario.ts:24 (Scenario.check)
- scenario: Feed ends with a departure whose fade will finish in the grace period. Its check steps the grace frames synchronously, so the done handler queued by the mix cannot run before check reads resolution counters. The check can miss a second done resolution from those frames. The runner's microtask yield during ordinary play does not apply to check.
- evidence: read
- severity: medium
- fix: apps/stress/src/run.ts, apps/stress/src/scenarios/feed/scenario.ts
- size: design
- cause: final checks that advance time must complete synchronously
- confidence: sure

## A run can record the revision of an unrelated checkout
- where: apps/stress/src/run.ts:24 (git)
- scenario: Invoke the stress CLI by absolute path with another Git checkout as the current directory. The scenarios load from blits, but rev-parse and status run in the unrelated checkout, so the report attributes the benchmark to its revision and dirty state.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: git metadata subprocess inherits caller working directory
- confidence: sure

## A teardown exception can hide the original run failure
- where: apps/stress/src/run.ts:78 (run)
- scenario: A registered scenario throws from step and then throws a different error from close. The finally block flushes the stream, but the caller receives only the close exception even though the run failed first in step.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cleanup throws from finally over the primary error
- confidence: sure

## A narrow viewport clips the live readout
- where: apps/stress/src/app.css:71 (.readout)
- scenario: At an effective viewport width of 240 CSS pixels after zoom, the 30ch monospace readout has a minimum width larger than the available content width. It cannot wrap its preformatted text and the app has no horizontal scroll, so the right end of the timing readout is inaccessible.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed minimum readout width combined with clipping
- confidence: sure

## An empty output root passes flag validation and fails during filesystem setup
- where: apps/stress/src/flags.ts:35 (RULES.root)
- scenario: Invoke stress idle --root "$RUN_ROOT" with RUN_ROOT empty. The parser accepts an empty directory value, then mkdirSync fails with ENOENT instead of main reporting an invalid flag and returning usage status 2.
- evidence: read
- severity: low
- fix:
- size: line
- cause: root rule accepts an empty path
- confidence: sure

## An accepted feed size can hang the first frame
- where: apps/stress/src/flags.ts:27 (RULES.size)
- scenario: Run stress feed --size 1e20 --frames 1. The CLI accepts the finite size and the workload computes a Poisson mean above 1e20. In the sampler, subtracting 20 no longer changes the remaining mean at that magnitude, so frame zero never completes. Feed needs an upper size bound before starting playback, including in the browser.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/feed/scenario.ts, apps/stress/src/run.ts, apps/stress/src/main.ts
- size: function
- cause: workload size accepted beyond the sampler's numeric range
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

<!-- done: 19 findings, files read: 10 -->
