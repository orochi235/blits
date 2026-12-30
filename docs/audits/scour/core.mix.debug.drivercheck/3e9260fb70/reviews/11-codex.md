## Reused prefixes merge objects that stopped being shared
- where: src/engine/mix/debug/baseline.ts:99 (reusePrefix)
- scenario: A scene reports two lists whose first entry refers to one shared record. On the next frame it appends to both lists and replaces the first entries with two independent records containing the same fields. Each prefix independently reuses the same saved node, so the expected frame still shares a record and the checker rejects an identical shared-transport run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: prefix reuse tracks fresh-to-saved mappings without checking the reverse mapping across paths
- confidence: sure

## Rebuilding an array breaks its aliases through a Map
- where: src/engine/mix/debug/baseline.ts:32 (Path.save)
- scenario: A driver exposes its event list as both `events` and `byChannel.get('main')` in the same output record. The baseline rebuilds the first list and leaves the Map pointing to the original snapshot list. The checker reports unequal sharing even when the two runs return the same output graph, including on the first frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: baseline graph traversal stops at native containers
- confidence: sure

## A growing self-referential log points back to its previous frame
- where: src/engine/mix/debug/baseline.ts:58 (Path.saveArray)
- scenario: A cumulative trace records an event with a reference to the trace itself, then appends another event. Its indexed prefix still matches because the prefix comparator seeds the two root arrays as paired. The saved entry keeps its reference to the shorter previous ArrayFrame, so the rebuilt trace breaks the cycle and the checker rejects an identical run.
- evidence: read
- severity: low
- fix:
- size: function
- cause: prefix entries retain backreferences to the old array frame
- confidence: sure

## Rebase misses an extra emission in a rolling log
- where: src/engine/mix/debug/drivercheck.ts:236 (checks)
- scenario: A scene declares `output: 'log'` and returns the most recent event in a one-entry rolling log, which docs/drivers.md explicitly permits. The driver incorrectly emits an event on the first non-advancing sync after rebase. The next ordinary frame emits the correct event and replaces the extra one before the first comparison. The earlier ruling's next-frame detection holds for a growing log, but fails for the documented rolling log.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the first rebase frame is skipped for both output modes
- confidence: sure

## The size limit is checked only under a one-second history
- where: src/engine/mix/debug/drivercheck.ts:278 (checks)
- scenario: A driver sizes its buffer from the history it receives, as DriverRun.limit documents. Its short-history path uses a bounded ring, while its long-history path retains one extra event beyond the configured bound. The ordinary run exercises that path but never calls size, and the one-second run checks a different buffer, so the checker returns no size problem.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/driver-run.ts
- size: function
- cause: size sampling is confined to a separately configured playback
- confidence: sure

## Date mismatches lose the differing values in the report
- where: src/engine/mix/debug/outputs.ts:116 (difference)
- scenario: A scene reports a Date beside a callback, as the conformance tests exercise. When the date differs on the shared transport, the comparator detects the timestamp mismatch. Both dates render as empty records and the diagnostic walk finds no enumerable fields, leaving the report to distinguish `{}` from `another {}` without showing either timestamp or the field that changed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: diagnostic traversal omits the native values compared by sameOutput
- confidence: sure

## The pause check reports new output after the scene resumes
- where: src/engine/mix/debug/drivercheck.ts:208 (checks)
- scenario: Use the conformance test's turning scene with 200 frames, a turn to rate 0 at frame 100, and a turn to rate 1 at the same mix time after 20 held frames. The checker writes rate 0 once, then the scene's normal frame work resumes the clock inside the 30-frame check. The next advancing frame legitimately changes the mix time in the output, which is reported as output changing at rate 0.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the pause loop assumes its initial rate write remains in force
- confidence: sure

## A callable in the output can hide a sharing mismatch in an Error cause
- where: src/engine/mix/debug/outputs.ts:11 (snapshot)
- scenario: A driver outputs a callback, the plain error detail record, and an Error constructed with that record as its cause. A shared-transport regression gives the Error a separate but equal detail record. The callback forces both snapshots through cloneOutput, where copiedNative clones each Error in isolation from the rest of the graph. The snapshots lose the alias in both runs and the checker accepts the changed output.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: fallback clones Error independently of its surrounding graph
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts
<!-- done: 8 findings, files read: 5 -->
