## Digest discards readable timings when a capture ends in a partial record
- where: apps/stress/src/digest.ts:41 (digest)
- scenario: Stop a long per-frame capture while its last JSONL write is in progress, or digest it while that write is still in progress. The valid header and all complete timing rows are present, but parsing the partial final row throws before the incomplete-capture check. Digest should report the complete rows and mark the capture incomplete.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Parses the entire file before checking for an interrupted capture
- confidence: sure

## Registry admits heatmap sizes that cannot be constructed
- where: apps/stress/src/registry.ts:17 (sizeFault)
- scenario: Run `npm run stress -- heatmap --size 5000000 --frames 1`, for example by adding zeros to the default size. The positive size passes validation and the CLI prunes and opens a capture, but heatmap tries to create an array of five billion cells and throws an invalid array length error. Refuse an unconstructible workload before pruning or opening a capture, as with an oversized feed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: No heatmap size limit despite size-proportional array allocation
- confidence: sure

## A malformed browser size edit starts a run at the default size
- where: apps/stress/src/main.ts:65 (start)
- scenario: Edit the size of a running heatmap to an incomplete exponent such as `1e` in a browser that permits that edit, then leave the field or press Restart. The number input exposes an empty value with `validity.badInput` set. Start treats it as an intentionally cleared field, restarts at size 5, and overwrites the edit. Invalid input should leave the current run playing and show the validation error.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Defaulting on an empty value before checking the number input's validity
- confidence: sure

## Pruning can delete a capture while its final check is still running
- where: apps/stress/src/run.ts:79 (run)
- scenario: Run a long heatmap soak whose lanes comparison takes more than ten minutes, then start another heatmap run in the same root after at least four newer heatmap captures. The comparison replays the workload synchronously after play stops touching the directory. The new invocation can prune the still-active directory, leaving the first invocation unable to publish findings and losing its recorded timings. Protect the active directory through finalization.
- evidence: read
- severity: medium
- fix: apps/stress/src/dirs.ts, apps/stress/src/play.ts
- size: design
- cause: The in-flight heartbeat covers frame playback only
- confidence: likely

## A partially written findings file makes digest treat a capture as complete
- where: apps/stress/src/digest.ts:48 (digest)
- scenario: Interrupt a run during its final `findings.json` write, after the timing stream has finished. An empty or partial findings file can remain. Digest reports normal timings with no incomplete-capture notice because that path exists, even though the findings cannot be read. The completion check should require a successfully published findings file.
- evidence: read
- severity: low
- fix: apps/stress/src/run.ts
- size: function
- cause: Direct final-file write combined with an existence-only completion check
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
