## Reusing an array prefix changes which entries share an object
- where: src/engine/mix/debug/baseline.ts:54 (Path.saveArray)
- scenario: A cumulative event log first outputs `[event]` and then `[event, event]` after retrying the same event. The second snapshot correctly contains two references to one event. The baseline reuses the first slot from the previous snapshot without registering its counterpart in `seen`, then saves the new slot from the current snapshot. It reconstructs two distinct events, so identical solo and shared logs fail the reference-aware comparison on the retry frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: prefix reuse bypasses the current frame's reference map
- confidence: sure

## Rebuilding a baseline breaks references shared with a collection
- where: src/engine/mix/debug/baseline.ts:30 (Path.save)
- scenario: A driver outputs `{ events, bySubject: new Map([['a', events]]) }` so tests can inspect both the current event list and its lookup by subject. The baseline rebuilds the direct array but returns the map untouched, with its value still pointing to the snapshot's original array. The shared run produces the same graph as the solo run and still fails comparison at frame 0.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: baseline traverses arrays and records but leaves other containers opaque
- confidence: sure

## The fallback snapshot erases Map entries when another field needs the fallback
- where: src/engine/mix/debug/outputs.ts:27 (plainCopy)
- scenario: Combine the callback field from the existing fallback snapshot test with a Map holding per-subject counts, as used by the quarks conformance scene before conversion to an object. If the solo run counts one emission and the shared run counts two, cloning either output fails on the callback. The fallback copies the Map's enumerable own keys into an empty object, so the checker accepts the two different counts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one cloning failure sends every collection through enumerable property copying
- confidence: sure

## Non-restoring drivers are never asked to draw at the sought time
- where: src/engine/mix/debug/drivercheck.ts:246 (checks)
- scenario: Extend the non-restoring particle conformance scene with an error on the first draw while scrubbing at the time just reported by `onSeek`. The documented host sequence calls `frame()` immediately after the seek and throws. The checker syncs the next frame before calling the driver again, so a failure confined to drawing at the sought time passes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the non-restoring path skips the post-seek draw
- confidence: sure

## The size check can flag a bounded history cache during its initial fill
- where: src/engine/mix/debug/drivercheck.ts:261 (checks)
- scenario: Run the existing slow-cache conformance scene at one-quarter of its tested rate, 0.0025, with its 1,000 mix-ms eviction window and the default 240 frames. At the 18,750-frame warm-up cap it reaches 750 mix ms, and the two 480-frame samples reach 769.2 and 788.4 mix ms. Each count grows during the initial fill, and the checker reports growth even though the cache begins evicting at 1,000 mix ms.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed warm-up cap can expire before eviction begins
- confidence: sure

## Output mismatch messages can show identical actual and expected values
- where: src/engine/mix/debug/outputs.ts:66 (show)
- scenario: A cumulative event log agrees for the first 30 entries, then the shared run emits an extra event. Comparison detects the mismatch, but both renderings keep only the first 77 characters of the matching prefix. The diagnostic shows the same text for each side and omits the extra entry and the log lengths.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: output previews truncate independently of the first difference
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 6 findings, files read: 5 -->
