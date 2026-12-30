## Driver checking throws on a detached DataView in an output
- where: src/engine/history/host-equal.ts:56 (equal)
- scenario: A driver outputs a record containing a DataView after its buffer was transferred, the same value shape constructed in the detached-view test in test/engine/mix/debug/clone.test.ts. The output snapshot falls back to keeping the detached view. Comparing two such output records reads DataView.byteOffset, which throws on a detached buffer, so checkDriver reports a playback throw even when the two outputs are equivalent. The comparison should handle the detached state without throwing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: view comparison reads throwing accessors on detached views
- confidence: sure

## Driver checking overlooks changed symbol-keyed fields retained in output snapshots
- where: src/engine/history/host-equal.ts:100 (equal)
- scenario: A driver outputs a log entry such as `{ [total]: 1, render }`, with a module-level symbol and callback. The callback forces the snapshot fallback, which keeps the enumerable symbol key. If shared playback outputs 2 under that key while keeping the same callback, sameOutput reports equality because Object.keys sees only render. The checker should detect the changed total.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: function
- cause: equality omits enumerable symbol keys
- confidence: sure

## Host history merges fixed-length and length-tracking views
- where: src/engine/history/host-equal.ts:54 (equal)
- scenario: A host replaces a whole-buffer `new Uint8Array(buffer, 0, 4)` with `new Uint8Array(buffer)` on a four-byte resizable ArrayBuffer with capacity eight. Host snapshots can preserve the view modes through native structuredClone, but logHost suppresses the replacement because the current lengths, offsets and bytes are equal. A patch can distinguish the two by cloning its host view and resizing the clone's buffer to eight, after which only the tracking view grows. Host history should retain the replacement.
- evidence: read
- severity: low
- fix:
- size: function
- cause: equal current view extents conceal different resize behavior
- confidence: sure

## Driver baseline keeps quadratic copies of an append-only log containing Maps
- where: src/engine/history/host-equal.ts:50 (equal)
- scenario: A driver with output set to log appends a Map of event fields each frame and returns the running array. When pairOutputPrefix compares two snapshots, it includes the temporary arrays created by spreading each Map and their temporary entry arrays in the returned pairs. Baseline.reusePrefix requires every old node in those pairs to exist in its saved table, which cannot contain those temporary arrays. Prefix reuse fails on every frame after the first Map, so the baseline retains a full independent array and its Map snapshots for every frame, growing quadratically for an append-only log.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts
- size: design
- cause: prefix pairing exposes comparator-created nodes as output references
- confidence: sure

## Files read

src/engine/history/census.ts
src/engine/history/host-equal.ts
src/engine/history/then.ts

<!-- done: 4 findings, files read: 3 -->
