## Projected placements can assign two subjects to the same plotted index
- where: src/engine/history/seek/places.ts:187 (withPlace)
- scenario: With tape history, record a place call that allocates index 0 to A, seek back before the call, then replace the plot with B at index 0 and a spare coordinate pair. Project across the recorded call. A's projected around signal reads B's coordinates because the projected placement installs the recorded index unconditionally. Live replay checks whether the index can be taken and allocates a separate index, which starts unpositioned.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: design
- cause: projected placement bypasses replay allocation and position checks
- confidence: likely

## A second projected deletion can erase the earlier stage's tombstone
- where: src/engine/history/seek/store.ts:181 (Along.delete)
- scenario: A taped sequence drops the same subject at two stops while a stepped voice stays active. The first stop's voice store records a deletion. The later stop's drop moves the shared deletion marker forward without preserving its old location. Asking the earlier stop for the subject after that can run its fill again and recover a record from before the first drop. The earlier stop should continue to report the subject absent.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/store.ts
- size: function
- cause: advancing a tombstone overwrites the earlier deletion
- confidence: likely

## Discarded tape branches leave their placement indices reserved
- where: src/engine/history/seek/places.ts:276 (prune)
- scenario: Keep a frame in history, place a string-keyed subject at a later frame, and seek back to the original frame. On the new branch place a different string-keyed subject, cutting the old tape future. Repeat from the same retained frame with a fresh ID each time. Each abandoned placement stays in unplaced because its time remains after the retained frame and string keys never collect. New branches keep growing the index and coordinate storage even though only the current tape future can replay a placement.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: reservations expire by history reach but ignore tape branch lifetime
- confidence: likely

## Files read

src/engine/history/seek/masked.ts
src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 3 findings, files read: 3 -->
