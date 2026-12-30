## Paused-history pruning forgets placements and drops that a time seek can still undo
- where: src/engine/history/seek/places.ts:146 (firstInReach)
- scenario: With 100 ms of history, sync at 0 and 150, make an early placement or drop in the 150 ms frame, then stay paused there long enough for the original 150 ms frame to age out. Call `place` for another subject to trigger pruning. A seek to 75 ms is still legal and uses the frame at 0, which history keeps as an anchor. The placement-pruning helper excludes that anchor because it is before the 50 ms cutoff. Pruning can therefore discard the placement's undo record or release the dropped subject's index even though seeking to 75 ms must undo the change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: excluding the retained frame that covers the cutoff
- confidence: sure

## A deferred numbered seek loses its paused frame when that frame pages out
- where: src/engine/history/seek/entry.ts:106 (pin)
- scenario: With a history store, record two frames at the same paused mix time, with a placement change in the second. Queue a seek to the first frame while a debugger holds the transport and that frame is resident. Step the hold far enough forward that both frames page out, prepare the first frame by number, and release the hold. The requested frame is available again through the prepared page. The resident object check nevertheless fails, so the queued seek becomes a time seek and lands on the second frame, restoring the placement change that the numbered seek should have excluded.
- evidence: read
- severity: low
- fix:
- size: function
- cause: treating loss of a resident frame object as loss of the frame
- confidence: likely

## Files read

src/engine/history/seek/entry.ts
src/engine/history/seek/places.ts

<!-- done: 2 findings, files read: 2 -->
