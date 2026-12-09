## Reusing a previously unpositioned index can make direct spatial reads disagree with lane fills
- where: src/engine/history/seek/places.ts:114 (place)
- scenario: Plot A with a position array large enough for A and one spare pair. Place B in the spare index without calling put, and let a ball query build the grid while that index is unpositioned. Drop B and place C in the freed index. The reused index now reads the spare coordinates, so an around signal or an inside test can see C there, but the grid still omits that index because reuse changes the positioning flag without invalidating the grid. A bounded fill should be able to find C at the coordinates that the direct read uses.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: line
- cause: reusing an index changes grid membership without marking the grid dirty
- confidence: sure

## Forward projection can miss a replayed placement when the same numeric subject is read as signed zero
- where: src/engine/history/seek/places.ts:142 (withPlace)
- scenario: In a mix keyed by numbers, place 0 after sync, then seek back before that call and project ahead across it. Probe -0 through an around weight or a within finder. The projected lookup only recognizes +0, so probing -0 falls through to the pre-placement lookup and misses. Live tape replay stores the index under SameValueZero, so both spellings find it.
- evidence: read
- severity: low
- fix: src/engine/history/seek/places.ts, src/engine/history/seek/store.ts
- size: line
- cause: projection uses Object.is in place of the store's SameValueZero equality
- confidence: sure

## Replaying a placement after a replacement plot can give two subjects the same index
- where: src/engine/history/seek/places.ts:124 (replayPlace)
- scenario: With taped history, place A at index 0 after a sync, then replace the plot with [B] at index 0. Seek back before the placement and then seek forward across it. The replacement plot cleared the placement journal and still maps B to 0. Replay inserts A at 0 without checking B, so place now reports 0 for both, put on either writes the same position, and numbering either can overwrite the other's lane entry. A recorded placement must reconcile with the live plot while preserving a distinct index per subject.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: design
- cause: replay claims a recorded index without checking its current owner
- confidence: sure

## Replaying a placement inside Mix.call loses the index it originally returned
- where: src/engine/history/seek/places.ts:252 (back)
- scenario: With taped history, register A through m.call('add A', () => { index = m.place(A); }) after a sync, then seek back to the frame before the call and forward across it. Back reserves the original index in unplaced, but Mix.call suppresses the individual place tape entry. The replayed callback uses the ordinary allocator, which skips the reserved index and returns a different one. A within finder that captured the initial index misses A after replay. The callback should recover the same index when replaying the same placement.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts, src/engine/mix/plot.ts, src/engine/history/tape/onseek.ts
- size: design
- cause: reserved placements can only be reclaimed by individual tape entries
- confidence: sure

## A projection across many placements can overflow the stack during a subject lookup
- where: src/engine/history/seek/places.ts:142 (withPlace)
- scenario: Place one permanent subject before sync, then record a batch of thousands of additional placements, seek back before the batch, and project past it. A within finder or around weight for the permanent subject must traverse one recursive at.get wrapper per replayed placement before reaching the original store. A sufficiently large ordinary batch overflows the call stack, while a live seek uses a flat store and can still read the subject.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: design
- cause: one recursive lookup wrapper is added per replayed placement
- confidence: sure

## Placement history keeps otherwise unreachable object subjects alive
- where: src/engine/history/seek/places.ts:120 (notePlace)
- scenario: Give a mix history without a tape, sync, then place transient objects and let the host discard them without explicit drop. The active index and finalizer are weak, but placed holds each object strongly until the history window passes its placement. While the clock stays paused within that window, even unreachable objects cannot be collected or have their indices reused. Object placements should preserve the weak lifetime promised by place.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: design
- cause: the placement journal stores weak subject keys as strong references
- confidence: sure

## Updating a newly allocated position through the plot array and moved leaves it invisible
- where: src/engine/history/seek/places.ts:359 (positioned)
- scenario: Plot one subject into an array with a spare coordinate pair, call place for a second subject, then write its returned index's coordinates into the array and call moved. The grid rebuild and the direct around signal both skip the new coordinates indefinitely because moved leaves the index in unpositioned. Calling put with the same coordinates makes it visible. The public put contract says the two ways to write coordinates are equivalent.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts, src/engine/mix/plot.ts
- size: design
- cause: only put can clear the unpositioned flag
- confidence: sure

## Clearing a store view can leave the same values readable
- where: src/engine/history/seek/store.ts:64 (Store.clear)
- scenario: Use the declared Store<string, string> interface with an Along instance, set 'a' to 'value', and call clear. A subsequent get('a') still returns 'value' because Along stores it in line and inherits a clear that only resets base-class storage. A Masked instance also keeps exposing keys from its underlying store after clear. The clear operation should have a defined effect on each view's visible contents or be absent from the interface for views that cannot support it.
- evidence: read
- severity: low
- fix: src/engine/history/seek/store.ts
- size: design
- cause: inherited clear resets backing fields the view does not use for all values
- confidence: sure

## Files read

src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 8 findings, files read: 2 -->
