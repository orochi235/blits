## A projected placement can borrow another subject's position after a replacement plot
- where: src/engine/history/seek/places.ts:183 (withPlace)
- scenario: With taped history, place A at index 0 in a later frame, then replace the plot with a list containing only B at index 0. Seek back before A's placement and project past it. The projection binds A to the recorded index 0, so both subjects read B's coordinates through around. A forward seek across the same call uses replayPlace, which sees the index is occupied and gives A a distinct index.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: function
- cause: projected placement skips replay's occupied-index check
- confidence: sure

## A replayed fresh placement can start with a position it never received
- where: src/engine/history/seek/places.ts:161 (replayPlace)
- scenario: Plot one subject, record place(A) at index 1 without calling put, then replot the first subject with a fresh zero-filled two-pair buffer. The new plot clears the placement journal. Seek back before place(A) and forward through it. replayPlace grows n without marking index 1 unpositioned, so A reads the spare (0, 0) coordinates through around. The public place contract leaves a fresh index unpositioned until put.
- evidence: read
- severity: medium
- size: function
- cause: replay bypasses fresh-index position initialization
- confidence: sure

## Replaying a grouped place–drop–place sequence swaps the subject's indices
- where: src/engine/history/seek/places.ts:135 (place)
- scenario: With taped history, call mix.call after the first frame and have its callback run place(A), drop(A), and place(A) again. The two placements originally return distinct indices because the drop parks the first. Seek to before that call and then forward through it. back inserts the two reservations newest first, so replay's first ordinary place claims the second index and its second place claims the first. A callback that uses the returned indices for a finder or its position array gets the opposite assignment on replay.
- evidence: read
- severity: medium
- size: function
- cause: first matching reservation is selected in rewind order
- confidence: sure

## A later stage can erase the value explicitly set on an earlier store stage
- where: src/engine/history/seek/store.ts:204 (take)
- scenario: Use the shared Along stores as in test/engine/history/seek/store.test.ts. Set key A to X on stage 0 and to Y on stage 1, then get A from stage 0. The second set overwrites the single run entry, and behind has no saved value for stage 0, so it calls make again. With the test's string factory that returns live:A>, the read returns live:A> instead of X. A stage that never wrote the key can fill it, but an explicit set should remain visible to that stage.
- evidence: read
- severity: low
- size: design
- cause: replacing the active run discards earlier explicit writes
- confidence: sure

## Files read

src/engine/history/seek/masked.ts
src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 4 findings, files read: 3 -->
