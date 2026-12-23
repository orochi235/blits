## Replaying a placement inside Mix.call erases its current position
- where: src/engine/history/seek/places.ts:142 (Places.place)
- scenario: With taped history and no plot, sync, then register A in a later frame through `m.call('add A', () => { m.place(A); })`. Set A's position at the center of an around ball using a separate `m.put(A, 0, 0)`. Seek before the call, then forward across it. Rewinding leaves the coordinates in the reserved index, but replay runs the callback through the ordinary allocator, which clears the reclaimed index to NaN. A's around weight is now zero. An individually recorded place reclaims the index without clearing the live coordinates.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/history/tape/onseek.ts
- size: function
- cause: reservation reclaim treats a replayed host callback as a new branch
- confidence: sure

## A projected placement can share an index with another subject after a replot
- where: src/engine/history/seek/places.ts:185 (Places.withPlace)
- scenario: In a taped mix, record a standalone place of A at index 0, seek before it, and plot B alone at index 0 with a finite position. Keep the recorded future available and project across the place. The projected placement installs A at the recorded index even though B occupies it, so a finder returning 0 or an around signal at B's coordinates can include both subjects. Live replay checks the collision and places A at a fresh index with no position.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: design
- cause: projected placement bypasses replay's index allocation rules
- confidence: likely

## Repeated clears grow one masked view's history without bound
- where: src/engine/history/seek/masked.ts:60 (Masked.clear)
- scenario: Reuse one masked store across a loop that sets a value, reads it, and clears the store before the next iteration. Even with a single key and a single view, every clear appends a marker that can never affect a read again. Each subsequent get scans all of those markers, so both retained memory and lookup time grow with the number of resets.
- evidence: read
- severity: low
- size: function
- cause: clear markers are kept per call even though only the latest marker per view is observable
- confidence: sure

## Files read

src/engine/history/seek/masked.ts
src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 3 findings, files read: 3 -->
