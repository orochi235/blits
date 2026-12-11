## Replayed placement can give two subjects the same index in a projection
- where: src/engine/history/seek/places.ts:183 (Places.withPlace)
- scenario: With a tape, place A at index 0 after an initial frame, then replace the plot with B at index 0. Seek before the place call and project ahead across it. The replacement plot is live and B keeps index 0. The projected placement also gives A index 0, so both subjects can pass a finder returning 0 or read B's plotted position. Live replay sends A through the allocator because 0 is occupied.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: design
- cause: projected replay bypasses index allocation
- confidence: sure

## Live replay treats spare plot coordinates as an initialized position
- where: src/engine/history/seek/places.ts:161 (Places.replayPlace)
- scenario: Plot B with spare coordinate pairs, then place A at index 1 without putting its position. Replace the plot with the same one-subject layout and spare capacity, seek before the place call, and replay it. The replacement clears the reservation and leaves index 1 at the end of the list. Replay takes that index without marking it unpositioned, so an around signal reads the spare coordinates and can apply full weight. Ordinary allocation at index 1 keeps A outside the ball until put.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay bypasses fresh-index initialization
- confidence: sure

## A new branch can inherit the discarded future's position on place
- where: src/engine/history/seek/places.ts:135 (Places.place)
- scenario: With history and no plot, place A in a later frame and put it at the center of a ball. Seek before that place call, then call place(A) directly to start a new branch, without calling put. The ordinary allocator finds the reservation from the rewound placement and reinstalls it with the old XY intact, so the ball sees A immediately. A fresh placement has no position until put, while replay of the recorded placement needs the reserved position.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: function
- cause: ordinary allocation uses the replay reservation without resetting owned coordinates
- confidence: sure

## A second projected drop erases the first stage's deletion
- where: src/engine/history/seek/store.ts:164 (Along.delete)
- scenario: Keep a general voice that holds A, record a drop of A, let a frame pass, and drop A again. Seek before the first drop and read ahead across both with a stateful voice or weight signal so the projection keeps the intermediate stages. The replay writes the first stage's deletion, then moves its sole tombstone to the second stage before the subject's first warm-up read. The first dropped stage can now reconstruct A's old record from the preceding copy, carrying state across the first drop where it should meet A afresh.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: advancing a tombstone discards its previous deletion interval
- confidence: sure

## Warming a projection can scan the same subject's future pose masks repeatedly
- where: src/engine/history/seek/masked.ts:43 (Masked.get)
- scenario: Record a sequence of drops and new from-current cues for the same subject on a tape, keeping a stateful voice active so read-ahead retains the event stages. Seek before the sequence and project past it. The copies replay all the drops before the first probe warms the stages. Each from-current lookup in an earlier stage walks past that subject's later tombstones in the shared version list. Repeating the sequence makes those lookups quadratic in the number of drops, despite view depth being documented to leave lookup cost unchanged.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reverse linear search in a sorted version list
- confidence: likely

## Files read

src/engine/history/seek/masked.ts
src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 5 findings, files read: 3 -->
