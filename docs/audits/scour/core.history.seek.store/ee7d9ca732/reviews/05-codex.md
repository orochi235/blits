## Replaying a callback claims repeated placements in reverse order
- where: src/engine/history/seek/places.ts:135 (Places.place)
- scenario: After an earlier frame on a tape-backed mix, use Mix.call to place A, drop A, then place A again. The drop parks the first index, so the two placements return different indices. Rewind before the callback and replay it. Back inserts the second reservation first, and place picks the first matching reservation in Map iteration order. The callback receives the two indices in reverse order.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: latest-first insertion into a reservation map consumed in insertion order
- confidence: sure

## Projected replay can assign a place already occupied by a replacement plot
- where: src/engine/history/seek/places.ts:187 (Places.withPlace)
- scenario: Record place(A) at index 0, then plot only B. The plot replaces the index table and clears the placement journal. Rewind before the recorded place and project forward across it. The projected placement takes index 0 alongside B and an around signal can read B's position for A. Live replay checks whether the index can be reclaimed and places A at a different index.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: design
- cause: projected placement bypasses index allocation and collision checks
- confidence: sure

## Clearing a filled store leaves deleted keys permanently masked
- where: src/engine/history/seek/store.ts:100 (Filled.delete)
- scenario: Construct a Filled whose loader returns a record for a string key, read and delete that key, then clear the store to begin a fresh read. The inherited clear resets the value table but leaves the deletion table alive. The loader still cannot fill the key, and cycling through distinct keys with delete and clear retains every tombstone.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Filled inherits a clear operation that only resets the base store
- confidence: sure

## A second deletion can erase a prior stage's deletion
- where: src/engine/history/seek/store.ts:172 (Along.delete)
- scenario: Use Along stages 0, 1 and 2 over one line with a loader that supplies a value for a string key. Read the key at stage 0, then delete it at stages 1 and 2. Reread stage 1. The second deletion moved the tombstone to stage 2, and stage 1 is outside both the value interval and the recorded gaps. The lookup calls the loader and resurrects the key. A later deletion should preserve the earlier stage's deletion.
- evidence: read
- severity: low
- fix:
- size: function
- cause: advancing a tombstone without recording its earlier stage
- confidence: sure

## Placement replay inside Mix.call clears the position that direct replay preserves
- where: src/engine/history/seek/places.ts:142 (Places.place)
- scenario: On a tape-backed mix without plot, place A inside Mix.call and put it at the center of a ball outside the callback. Seek back before the call and forward through it. Back keeps the position in the reserved index, but the callback calls place, which reclaims that index and overwrites the coordinates with NaN. The same placement recorded directly reclaims the index via replayPlace and keeps the position.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: function
- cause: reservation recovery treats replayed callbacks as new branch allocations
- confidence: sure

## Files read

src/engine/history/seek/masked.ts
src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 5 findings, files read: 3 -->
