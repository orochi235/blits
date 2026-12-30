## NumberChannel rejects a channel that holds numbers in one variant
- where: src/types/trace.ts:86 (NumberChannel)
- scenario: Define a pose with an optional `reading?: number | 'offline'` channel using `last<number | 'offline'>()`. A caller tracing that channel across an online and offline interval is rejected by `Trace.of`, even though the trace reader already returns the numeric readings and emits NaN for the offline readings. The filter checks whether every non-null member is numeric instead of whether the channel can hold a number.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: whole-union numeric check
- confidence: sure

## Trace grid documentation promises sampling for a single-time window
- where: src/types/trace.ts:19 (TraceOptions.grid)
- scenario: On a gridded mix, request `trace(100, 100, { grid: 5 })`. The documented rule for an explicit grid says the result is sampled and inexact, but the reader returns one exact point before it considers the sampling path. The contract should describe the exact single-time result.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing single-time exception
- confidence: sure

## A later preparation can replace a still-valid prepared page
- where: src/types/transport.ts:102 (Transport.prepare)
- scenario: With both times older than memory, await `prepare(100)` and then `prepare(200)` without advancing the clock or consuming a page. The second load replaces the sole prepared page with one starting at 200. An immediate `project(100)` throws HistoryMiss even though the documented consumption and expiry conditions have not occurred. Document that an incompatible preparation can replace the pending page.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: replacement of the single prepared slot is undocumented
- confidence: sure

## A short paused history can hold frames past the documented host-time limit
- where: src/types/history.ts:12 (HistoryOptions.ms)
- scenario: Keep 100 ms of history, reach a positive mix time, set rate to 0, and continue syncing on a 60 Hz display. The first paused frame can still be projected by number after 200 ms of host time. Frames.push waits until at least 32 frames are eligible before removing any for age. The retention contract should account for this batching.
- evidence: read
- severity: low
- fix:
- size: line
- cause: documented expiry omits the frame eviction batch
- confidence: sure

## Cloned keeps required Error metadata that the snapshot discards
- where: src/types/watch.ts:258 (Cloned)
- scenario: Put `Object.assign(new Error('offline'), { detail: { code: 'OFFLINE' } })` in a pose's replacement channel. In a typed watcher, `frame.probed[0]!.pose.error.detail.code` typechecks. The snapshot clones Error through native structuredClone, which drops the custom detail field, so the read throws. The snapshot type must account for Error's native clone shape.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: Error falls through to the mapped record type
- confidence: sure

## Registry entries accept subjects from unrelated mixes
- where: src/types/watch.ts:15 (Registry.entries)
- scenario: A debugger lists an object-subject mix and a string-subject mix, takes a selected subject from the first entry's `subjects()`, and retains that selection when switching entries. `second.read(selected)` typechecks because both entries expose `Watched<unknown, unknown>`. Inspection hands the object to the second mix's string patch, which can throw on `subject.toUpperCase()`. The registry's erased type should preserve the association between an entry and the subjects it can read.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: design
- cause: unknown subject type exposes unsafe inputs on heterogeneous entries
- confidence: sure

## Files read

src/types/history.ts
src/types/trace.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 6 findings, files read: 4 -->
