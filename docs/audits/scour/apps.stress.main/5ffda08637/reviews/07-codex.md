## A torn final record prevents digesting an interrupted capture
- where: apps/stress/src/digest.ts:41 (digest)
- scenario: A benchmark is killed during a write or runs out of disk space after recording complete frames, leaving a partial final JSON line. Parsing that line throws before digest can summarize the complete records and report the capture as incomplete.
- evidence: read
- severity: low
- fix: apps/stress/src/digest.ts
- size: function
- cause: parses the unterminated tail as a complete record
- confidence: sure

## Prune can delete a run that refreshed its heartbeat after the scan
- where: apps/stress/src/dirs.ts:41 (prune)
- scenario: An older run is suspended long enough for its directory mtime to pass the ten-minute cutoff. Another process reads the old mtime while pruning. The first run resumes and touches its directory before the second process deletes it, but the second process still deletes it using the stale scan result. The resumed run loses its output instead of getting the documented recent-touch protection.
- evidence: read
- severity: low
- fix: apps/stress/src/dirs.ts, apps/stress/src/play.ts, apps/stress/src/run.ts
- size: design
- cause: heartbeat and deletion are unsynchronized
- confidence: sure

## An unparseable size edit silently starts the default workload
- where: apps/stress/src/main.ts:65 (start)
- scenario: While playing heatmap at size 2, enter an incomplete exponent such as `2e` in the size field and commit the edit. A number input can display that edit with an empty value and badInput set. The handler treats it as a deliberately cleared field, starts size 5, and overwrites the edit. It should report invalid input and leave size 2 playing.
- evidence: read
- severity: low
- fix: apps/stress/src/main.ts
- size: line
- cause: falls back on an empty value before checking badInput
- confidence: sure

## A long post-play check leaves its live capture unprotected from retention
- where: apps/stress/src/run.ts:79 (run)
- scenario: Run a large heatmap capture whose lane-comparison replay in check takes more than ten minutes. The last heartbeat was in play. If enough newer heatmap runs start in the same output root, prune can delete this still-running capture during the replay. When the check finishes, writing findings.json fails because the directory is gone.
- evidence: read
- severity: medium
- fix: apps/stress/src/run.ts, apps/stress/src/dirs.ts
- size: design
- cause: directory liveness ends before the synchronous verification phase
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

<!-- done: 4 findings, files read: 10 -->
