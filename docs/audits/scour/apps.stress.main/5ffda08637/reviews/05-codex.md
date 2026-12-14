## Digest discards the readable prefix of an interrupted capture
- where: apps/stress/src/digest.ts:41 (digest)
- scenario: Stop a long capture while its last record is being written. With a complete header and earlier records on disk, a partial final JSON line makes digest throw before it can report the available timings or mark the capture incomplete.
- evidence: read
- severity: medium
- size: function
- cause: unconditional parse of the trailing record
- confidence: sure

## Capped windowed captures report the end of the first omitted window as the cutoff
- where: apps/stress/src/play.ts:68 (play)
- scenario: When the cap rejects a window covering frames 2000–2099, none of those timings are recorded. The marker and digest report frame 2099 as the cutoff, although the first missing frame is 2000. Per-frame captures report the first missing frame.
- evidence: read
- severity: low
- size: line
- cause: passing the window end as the omitted frame
- confidence: sure

## Malformed size input silently starts a default-sized workload
- where: apps/stress/src/main.ts:65 (start)
- scenario: Enter an unfinished number such as `1e` in the size field and click Restart. The number input has badInput set and exposes an empty value. The page treats it as a cleared field, starts the default workload, and overwrites the input instead of reporting the invalid size and keeping the current run.
- evidence: read
- severity: low
- size: function
- cause: empty string fallback ignores number input validity
- confidence: sure

## Browser catch-up skips the stateful heatmap read on intermediate frames
- where: apps/stress/src/main.ts:131 (tick)
- scenario: Run the heatmap at 30 Hz or let one animation callback arrive late. Catch-up steps two or more workload frames, but heatmap has no verify callback, so only the last frame gets a pull through draw. The headless runner pulls after every step. Pull can commit due motion changes on this history-free mix, so the same seed and frame count no longer exercise the same sequence of spring reads and commits.
- evidence: read
- severity: medium
- size: function
- cause: per-frame reads are gated on verification
- confidence: sure

## Retention can delete a run while it is checking its results
- where: apps/stress/src/run.ts:79 (run)
- scenario: Run a long heatmap capture whose opposite-lanes replay takes over ten minutes. The last heartbeat happened during play, and heatmap's check replays the full workload synchronously. If five newer heatmap runs start in the same root while that check is still running, prune can remove the original capture. The original run then fails to write findings.json into its deleted directory.
- evidence: read
- severity: medium
- fix: apps/stress/src/dirs.ts, apps/stress/src/scenarios/heatmap/scenario.ts
- size: design
- cause: liveness expires during synchronous post-run checks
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

<!-- done: 5 findings, files read: 10 -->
