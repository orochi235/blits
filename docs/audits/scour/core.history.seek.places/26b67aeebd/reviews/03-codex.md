## Reusing an unpositioned index leaves it out of the built grid
- where: src/engine/history/seek/places.ts:114 (place)
- scenario: Plot one subject with room for a second in the host array, place a second subject, and run a ball query so the grid builds while the second index is unpositioned. Drop the second subject and place a third. The third reuses that index and `around` accepts its host coordinates, but a laned ball query misses it until the grid is rebuilt. Both paths should see the reused index at the host coordinates.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: line
- cause: reactivating an index does not invalidate the grid
- confidence: sure

## A projected placement treats signed zeros as different subjects
- where: src/engine/history/seek/places.ts:142 (withPlace)
- scenario: With a numeric subject ID, place `-0` during a recorded interval, give it a position, seek back before its placement, and project forward across that call. Probe ID `0` with an `around` weight. The projection misses the placement while a live replay finds it. The same subject ID should find the same placement on both paths.
- evidence: read
- severity: low
- fix: src/engine/history/seek/places.ts, src/engine/history/seek/store.ts
- size: line
- cause: projected placement uses Object.is instead of store key equality
- confidence: sure

## A placement inside Mix.call gets a new index on live replay
- where: src/engine/history/seek/places.ts:107 (place)
- scenario: On a tape-backed mix, call `mix.call('add', () => mix.place(dot))` in a later frame. Seek to an earlier frame, then seek forward through the call. Rewind reserved the original index, but replay runs the callback through ordinary `place`, which allocates another index and leaves the original reservation behind. The replayed callback should get its original index, including when a finder or the host's plotted positions depend on it.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/history/tape/onseek.ts
- size: design
- cause: index reservations are consumed only by individually taped placements
- confidence: sure

## Replaying a pre-plot placement can assign one index to two subjects
- where: src/engine/history/seek/places.ts:133 (replayPlace)
- scenario: Record `place('a')` at index 0, then replace the plot with `plot(['b'], xy)`. Seek back before the placement and then forward across it. Replacing the plot cleared the placement journal without retiring the taped call. Replay binds `a` to 0 alongside `b`, so probing `a` can read `b`'s coordinates and the index has conflicting owners.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: design
- cause: plot replacement and taped placements use different lifetimes
- confidence: sure

## Projecting through a bulk placement can overflow the lookup stack
- where: src/engine/history/seek/places.ts:142 (withPlace)
- scenario: Record a bulk load with tens of thousands of separate `place` calls on a tape that retains the batch. Seek back before it and project ahead past the batch. Probe an existing subject weighed by `around`. The lookup calls through one closure per replayed placement before it reaches the existing subject and can throw a stack overflow. Live replay uses a single store lookup.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: design
- cause: projected placements stack recursive lookup wrappers
- confidence: sure

## A paged mix retains old placements and drops after the host expires their tape entries
- where: src/engine/history/seek/places.ts:223 (prune)
- scenario: Use paged history with a host-bounded tape and repeatedly place and drop short-lived scene objects. After old tape entries expire, the placement and parked-drop entries still strongly hold those objects and the parked indices stay reserved. The periodic prune skips paged mixes and the prune calls from place and drop receive negative infinity, so neither journal shrinks with the retained tape.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/mix/plot.ts, src/engine/voice/drop.ts
- size: design
- cause: placement retention has no cutoff tied to a bounded paged tape
- confidence: sure

## A long projection with drops can overflow while reading a surviving subject's pose
- where: src/engine/history/seek/store.ts:84 (Masked.get)
- scenario: Keep a signal-weighted voice running while recording one subject drop per frame over tens of thousands of frames, with a tape and history window covering the run. Seek back and project past the drops to a new `from: 'current'` voice. The projected stages each wrap the previous pose store on their first drop. Looking up a surviving subject's base pose traverses those wrappers recursively and can exhaust the stack, even when the subject was never dropped.
- evidence: read
- severity: low
- fix: src/engine/voice/drop.ts, src/engine/history/tape/copy.ts
- size: design
- cause: projected pose stores recursively delegate to earlier stages
- confidence: sure

## Files read

src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 7 findings, files read: 2 -->
