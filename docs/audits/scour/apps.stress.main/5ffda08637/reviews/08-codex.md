## Digest throws on a capture interrupted in the middle of its last record
- where: apps/stress/src/digest.ts:41 (digest)
- scenario: A runner is killed during a write, leaving a valid header and complete frame records followed by the beginning of one JSON line. The digest throws while parsing that trailing line instead of reporting the already recorded frames and marking the capture incomplete.
- evidence: read
- severity: medium
- size: function
- cause: parses the entire capture before checking for incompleteness
- confidence: sure

## Digest accepts a partially written findings file as a completed capture
- where: apps/stress/src/digest.ts:48 (digest)
- scenario: A run finishes recording all frames but is interrupted after opening or partially writing findings.json. Digest reports normal timing summaries without the incomplete-capture warning, even though the run's findings cannot be read.
- evidence: read
- severity: low
- size: function
- cause: file existence is used as the completion check
- confidence: sure

## An unfinished size edit silently starts the default workload
- where: apps/stress/src/main.ts:65 (start)
- scenario: Enter an incomplete exponent such as `1e` in the size number input and leave the field or click Restart. The browser reports badInput and exposes an empty value. The handler treats that as a deliberate blank, overwrites the edit with the default size and starts a new run. It should report the invalid edit and preserve the running workload.
- evidence: read
- severity: medium
- size: line
- cause: checks the sanitized value before the number input's validity
- confidence: sure

## Prune can delete an active capture during a long final check
- where: apps/stress/src/run.ts:79 (run)
- scenario: Use the documented frame override to run a long heatmap benchmark. Its final check can replay the entire workload on a second mix, taking more than ten minutes. If four newer heatmap directories exist and another heatmap starts after the directory's last heartbeat expires, prune removes the active run's directory. The original runner then fails to publish findings.json.
- evidence: read
- severity: medium
- fix: apps/stress/src/dirs.ts, apps/stress/src/play.ts
- size: design
- cause: the liveness heartbeat stops before the final check
- confidence: likely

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
