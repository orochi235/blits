## Lazy rewind keeps dropped string IDs and their records beyond the history window
- where: src/engine/history/seek/restored.ts:129 (Restored.back)
- scenario: Under a long-lived stateful voice, sync a frame, then introduce many new string IDs, probe them, and drop them. Seek back to the frame before any of those IDs was met and continue on a new branch. Those subjects had no records at the seek destination, but each ID and its abandoned record remain strongly held in `went` until that exact ID is read or dropped or the whole voice is cleared. Repeating with fresh IDs grows this store beyond the retained history.
- evidence: read
- severity: medium
- size: design
- cause: pending restorations for strong keys have no expiry
- confidence: sure

## A recycled plot index can stay unpositioned despite having coordinates
- where: src/engine/history/seek/places.ts:107 (Places.place)
- scenario: Plot one subject with an array that has room for two coordinate pairs, place a second subject at index 1 without giving it a position, then drop it. Place a third subject, which reuses index 1. Write the third subject's coordinates into the host array and call `moved()`. The public plot contract says a recycled index reads the array, but the old `unpositioned` flag still hides it from `around` and ball bounds. Calling `put` for the same coordinates makes it visible.
- evidence: read
- severity: medium
- size: line
- cause: recycled indices inherit the preceding subject's position flag
- confidence: sure

## Historical reads forget a real target rejection when the subject later fades
- where: src/engine/history/seek/leavings.ts:65 (Leavings.at)
- scenario: With history on, probe a subject while its voice's `target` rejects it. The voice stores a real negative record with `metSeq` set. In a later frame, fade that subject out with `over: 0`, then project the original frame. The fade's leaving contains that negative record, but `at` discards it because the fade happened after the cut. The projection asks `target` again and can include the voice if the subject has since become eligible. The original frame should still read the cached rejection.
- evidence: read
- severity: medium
- size: line
- cause: all negative records left with a fade are treated as synthetic
- confidence: sure

## Drops accumulate while a paused clock sheds the frames that could rewind them
- where: src/engine/history/seek/places.ts:190 (Places.prune), src/engine/history/seek/leavings.ts:41 (Leavings.expire)
- scenario: Start a taped mix at rate 0 with a finite in-memory history window and no archive. Keep syncing with advancing host timestamps while placing, probing, and dropping fresh subjects under a looping voice. All drops have one mix timestamp, and the transport discards the older numbered frames in this paused run. Both expiry queues only test mix time, so they retain the dropped subjects and records forever while paused, and new placements keep allocating fresh indices. Entries older than the earliest remaining readable frame should age out.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/mix/plot.ts, src/engine/voice/drop.ts, src/engine/history/leave-expiry.ts
- size: design
- cause: expiry ignores frame retention at a constant mix timestamp
- confidence: sure

## Paging same-frame departures loses the subject's earlier incarnation
- where: src/engine/history/seek/leavings.ts:43 (Leavings.expire)
- scenario: With an archive configured, probe a stateful subject, then in a later frame drop it, probe it again, and drop it again. Expiry hands each leaving separately to the pager under the same mix, stream, voice, subject, and frame key. The persisted key and the reload merge represent only one of the two departures. An archived read before that frame needs the first incarnation, and a strict read of the drop frame needs the second one the probe saw. The same stored record cannot answer both.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/history/paging.ts, src/engine/history/unpage.ts
- size: design
- cause: the paging path has no representation for multiple departures under one frame key
- confidence: sure

## A second projected drop revives the record at the first drop's stage
- where: src/engine/history/seek/store.ts:192 (Along.delete)
- scenario: Probe a subject of a stateful patch, record dropping and probing it on two separate frames, then seek back before both and project past them. Ahead replay builds both stages before warming the subject. The first stage reads the pre-drop record while preparing its drop, then marks it gone. The second stage's deletion moves that one gone flag forward, leaving the old value's run covering the first stage. During warm-up, `behind` returns the pre-drop state at the first stage. The first post-drop read should initialize a fresh record.
- evidence: read
- severity: medium
- size: design
- cause: a shared line only records the newest deletion for each key
- confidence: sure


## A historical projection loses a dropped subject's spatial index without a tape
- where: src/engine/history/seek/places.ts:221 (Places.backTo)
- scenario: Enable history without a tape, plot a subject inside an `around` voice's ball, sync and probe it, then drop it in a later frame. Project the earlier frame. History can recover the voice record, but the spatial lookup returns zero because the index was released immediately and `backTo` finds no parked drop. The same project call with a tape restores the index and reads the earlier contribution. Backward projection requires history and works without a tape.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts, src/engine/mix/move.ts, src/engine/mix/plot.ts
- size: function
- cause: index retention is gated on seek replay instead of historical readback
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/places.ts
src/engine/history/seek/restored.ts
src/engine/history/seek/store.ts

<!-- done: 7 findings, files read: 5 -->
