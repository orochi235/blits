## The every-frame queue retains completed arc voices after their final frame
- where: src/engine/voice/due.ts:37 (DueQueue.push)
- scenario: Run a finite arc in a mix without history and stop driving the mix after the frame that finishes the arc. The visit schedules the arc owner for another frame because it holds children. The subsequent settleArcs pass retires it, and pruning releases it and clears its Ref. The new entry is in every, which finishEvery and pruneRetired do not clear, so it still holds the retired voice and its state until another frame. Released voices should be collectible even when the final frame is the last sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direct voice references in a deferred-removal queue
- confidence: sure

## A throwing fit triggered by placement leaves a cue playing without a handle
- where: src/engine/voice/cue.ts:454 (enter)
- scenario: Give a span child an earliest anchor that waits on a named start on an explicit score. Cue a top-level voice with that name and score and a numeric anchor.start. Have the span's custom fit throw once the waiting child becomes eligible. The new voice is inserted and indexed before place resolves its start and refits the span. The exception escapes before cue creates the handle or records the cue, but the voice remains in the mix and can play on subsequent syncs. The failed call should leave no new voice behind.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, src/engine/time/spans.ts
- size: design
- cause: placement can call an untrialed fit after cue insertion
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 2 findings, files read: 3 -->
