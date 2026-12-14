## Digest throws on a capture interrupted in the middle of its last record
- where: apps/stress/src/digest.ts:41 (digest)
- scenario: A documented headless run is killed while its stream is writing a window record, leaving a complete header and earlier records followed by a partial JSON line → digest throws on that line before reaching its incomplete-capture report and cannot summarize the intact records.
- evidence: read
- severity: medium
- size: function
- cause: eager parsing of the unterminated tail
- confidence: sure

## An active heatmap run can be pruned during its final replay
- where: apps/stress/src/run.ts:79 (run)
- scenario: Run a long heatmap benchmark such as the size-50 workload in bench/runs. Its final check replays every frame in a second engine, but the last heartbeat came from play. If the replay takes over ten minutes and four newer heatmap directories exist, starting another heatmap run removes the original output directory during the check. The original run then fails to save findings and loses its capture despite still being active.
- evidence: read
- severity: medium
- fix: apps/stress/src/run.ts, apps/stress/src/dirs.ts, apps/stress/src/play.ts, apps/stress/src/scenarios/heatmap/scenario.ts
- size: design
- cause: liveness tracking stops before synchronous verification
- confidence: sure

## Browser catch-up omits the per-frame reads used by the headless workload
- where: apps/stress/src/main.ts:131 (tick)
- scenario: Open heatmap and let the browser fall a few frames behind, as it can on a slow machine or after backgrounding the tab. A catch-up callback advances up to four frames and pulls the subjects once in draw. Headless pulls every subject after each step. The browser skips the intermediate probe workload, including the point at which a motion pull can commit due changes in a mix without history.
- evidence: read
- severity: medium
- size: function
- cause: per-frame reads gated on optional verification
- confidence: sure

## Invalid size text can restart the benchmark at the default size
- where: apps/stress/src/main.ts:65 (start)
- scenario: With a custom size running, leave an incomplete exponent such as 2e in the size box and press Restart. A number input can expose an empty value with validity.badInput set. The page treats that state as an intentionally blank field, silently replaces the custom run with the default, and overwrites the input instead of reporting the invalid size and keeping the live run.
- evidence: read
- severity: low
- size: line
- cause: defaulting before checking bad input
- confidence: sure

## A custom output directory can mark a clean source tree dirty
- where: apps/stress/src/run.ts:73 (run)
- scenario: From a clean checkout, run `npm run stress -- idle --root local-captures` with that directory unignored. The stream can create `frames.jsonl` before the Git status snapshot, so the runner records `dirty: true` based on its own output even though it started from clean sources. Whether the first run reports this can depend on when the asynchronous open completes.
- evidence: read
- severity: low
- size: function
- cause: provenance sampled after opening the capture
- confidence: sure

## Clicking Restart after a field edit starts the workload twice
- where: apps/stress/src/main.ts:163 (event listeners)
- scenario: Edit the seed or size, then click Restart while that input still has focus. The input change starts the updated run when the field loses focus. The button click then creates the same run again and immediately closes the first replacement. With a large workload the same click pays setup twice.
- evidence: read
- severity: low
- size: function
- cause: change and click independently start runs on one gesture
- confidence: sure

## Catch-up rebases playback to a frame it never stepped
- where: apps/stress/src/main.ts:142 (tick)
- scenario: Resume a backgrounded kiosk tab and let the callback hit the four-step catch-up limit. The loop leaves frame pointing to the next unstepped index, and the rebase makes that index due at the current callback time. At the next callback one scenario frame later, two steps are due instead of one, advancing playback one frame past the cadence of the last drawn state.
- evidence: read
- severity: low
- size: line
- cause: rebase uses the next frame instead of the last stepped frame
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

<!-- done: 7 findings, files read: 10 -->
