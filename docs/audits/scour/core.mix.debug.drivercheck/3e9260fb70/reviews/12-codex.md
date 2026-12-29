## Reused cyclic array prefixes point back to an earlier frame
- where: src/engine/mix/debug/baseline.ts:105 (reusePrefix)
- scenario: A growing plain-data event log contains a header with a reference back to the log, for example `log.push({ log })` followed by appending ordinary events. Prefix pairing accepts the reference to the old root as corresponding to the new root. The retained header then rebuilds its reference as the old, shorter array. Identical standalone and shared runs compare unequal at the first append, because `sameOutput` checks reference correspondence.
- evidence: read
- severity: medium
- fix: src/engine/history/host-equal.ts
- size: function
- cause: prefix pairing excludes the root without checking whether a retained entry references it
- confidence: sure

## A baseline splits a reference shared by an array field and a Map
- where: src/engine/mix/debug/baseline.ts:32 (Path.save)
- scenario: Return `{ events, byName: new Map([['all', events]]) }` from both standalone and shared runs, with `events` an ordinary array. The baseline rebuilds the direct array field but leaves the Map pointing to the original array in the snapshot. The shared snapshot retains one array. The earlier ruling does not apply because `sameOutput` now traverses Map entries and enforces graph identity. A conforming driver reports a shared-transport difference on the first frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: containers kept verbatim can reference nodes that are rebuilt separately
- confidence: sure

## Independent reused prefixes can merge distinct event objects
- where: src/engine/mix/debug/baseline.ts:107 (reusePrefix)
- scenario: Two output logs start with the same event object in both, then the driver replaces one log's entry with a separate, equal record before the next frame. Both paths can reuse their prefixes independently, and each maps its distinct fresh event to the one old stored node. The reconstructed baseline still shares the event while the matching shared-transport snapshot has two distinct events. The prior ruling assumed alias identity was ignored, whereas the current comparator rejects this mismatch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: prefix reuse checks the mapping from each fresh node but allows two fresh nodes to map to one stored node
- confidence: sure

## The checker skips size bounds on shared and paused runs
- where: src/engine/mix/debug/drivercheck.ts:273 (checks)
- scenario: A driver testing shared-transport support declares a size and a limit of 60 on every run, but omits its cache eviction when attached to a transport. It can return the same output on every run. The shared cache exceeds 60 during the ordinary 240-frame check, yet the only size samples come from the separate standalone run and the checker passes. The documented size check applies after every frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/driver-run.ts
- size: design
- cause: size validation is confined to the standalone warmup and endurance run
- confidence: sure

## Map and Set differences are reported as indistinguishable empty records
- where: src/engine/mix/debug/outputs.ts:116 (difference)
- scenario: In the checker's existing Map and Set cases, standalone and shared outputs differ in their collection values. The comparison detects the mismatch, but both diagnostic passes inspect only enumerable own keys and omit the contents. With the same callable beside each collection, the sentence shows the same output twice with an “another” prefix and gives neither the changed value nor its location.
- evidence: read
- severity: low
- fix:
- size: function
- cause: diagnostic traversal omits the comparator's value-bearing built-in containers
- confidence: sure

## An explicit scene seek leaves discarded frames in the replay line
- where: src/engine/mix/debug/driver-run.ts:64 (run.frame)
- scenario: A restoring scene plays forward for 200 frames, seeks back to its first frame once from its frame callback, then continues forward for the remaining 40 frames. The recorder only trims its stretches when a negative-rate drive is active, so the line still includes frames of the discarded future. The ordinary replay selects a quarter-way frame from that future and tries to seek by its stale sequence number. The checker should choose a surviving stretch and does not need the driver to run backward to encounter a discarded future.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: timeline bookkeeping recognizes reverse-rate drive but ignores explicit backward seeks
- confidence: sure

## A bounded log can hide an extra emission on the rebase frame
- where: src/engine/mix/debug/drivercheck.ts:236 (checks)
- scenario: A scene declares the documented rolling-log mode and retains only its latest event. A faulty driver emits an extra event with a different payload on the first nonadvancing sync after rebase, then ordinary advancing frames replace it. The next compared frame is already equal to straight playback. The earlier ruling assumes the extra event stays in the log until that comparison, which is false for a rolling log of capacity one. The first post-rebase snapshot should be compared with the last pre-rebase log snapshot.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the first post-rebase output is discarded regardless of output mode
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 7 findings, files read: 5 -->
