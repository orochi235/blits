## Baseline breaks sharing between a Map and an array in the same output
- where: src/engine/mix/debug/baseline.ts:32 (Path.save)
- scenario: A driver returns `{ events, byName: new Map([['start', events]]) }`, exposing its event list directly and through an index. Even identical standalone and shared outputs fail comparison. The baseline rebuilds the direct list but leaves the Map pointing at the snapshot's original list. The earlier ruling assumed comparison ignored aliases and Map contents. The current `sameOutput` checks both, and the drivercheck tests exercise both rules.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: opaque nodes retain references into the unreconstructed graph
- confidence: sure

## Independent prefix reuse can merge objects that were separated in the new frame
- where: src/engine/mix/debug/baseline.ts:107 (reusePrefix)
- scenario: A driver's output has two event lists, initially `{ left: [event], right: [event] }`. On a later frame it replaces the right entry with an equal copy. Both lists independently match their old prefixes and both reuse the same stored event node. The rebuilt baseline still shares the entry, so `sameOutput` flags the correct output of an identical shared run. The current comparator observes alias identity, as the sharing test in drivercheck.test.ts confirms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reuse checks fresh-to-stored consistency without checking stored-to-fresh consistency across prefixes
- confidence: sure

## Retention violations during pause, replay, or shared playback escape the size check
- where: src/engine/mix/debug/drivercheck.ts:277 (checks)
- scenario: Adapt the documented bounded rolling log so the driver also keeps a private queue of sync records and normally clears it when time advances. A regression leaves the queue growing on paused frames, past the run's declared limit, while the emitted log stays still. The pause check never asks for size, and the separate straight playback with one second of history never reproduces the leak. The same gap applies to cache growth specific to a seek or shared transport. The driver guide promises the limit is checked on every played frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/driver-run.ts
- size: design
- cause: size is measured only in a separate standalone playback
- confidence: sure

## Mismatch messages omit the changed contents of ordinary Map, Set, and Date outputs
- where: src/engine/mix/debug/outputs.ts:116 (difference)
- scenario: The driver's standalone output contains `{ value: new Map([['value', 0]]) }` and the shared output contains the same record with 1 in the Map, as in the checker tests. The comparator detects the change, but both renderings say `{"value":{}}` and the mismatch walker finds no enumerable Map fields. The message says one rendering differs from “another” identical rendering without showing the changed entry. The same path hides changed Set members and Date times, also exercised by those tests.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mismatch rendering and traversal omit built-in contents that comparison reads
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 4 findings, files read: 5 -->
