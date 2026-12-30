## Paused pruning forgets placements a time seek between frames still needs
- where: src/engine/history/seek/places.ts:146 (firstInReach)
- scenario: With 40 ms of history, plot a subject, sync at 450 and 500, pause at 500, and drop the subject in the paused run. Touch the mix on successive paused syncs until the drop’s own frame expires. The cutoff is 460, and history retains frame 450 so that seek(475) or project(475) can land on it. Placement pruning starts at the next frame number because frame 450 is below the cutoff. It frees the dropped subject's index, so the valid seek or projection loses a subject that was still placed at 475.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: excludes the frame that covers the start of the time window
- confidence: sure

## A replacement plot discards reservations for placements already undone
- where: src/engine/history/seek/places.ts:233 (set)
- scenario: Plot a subject at index 0, sync, and in a later frame run a Mix.call that places a second subject at index 1. Seek back before that call, then replace the plot with an empty list and replay the call. Index 1 is still available, but clearing unplaced erases the association between the index and its call. The grouped replay has no separate recorded index and returns 0. A within finder using the original index misses the subject. The history decision keeps an undone placement's index reserved while its call can still replay.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: design
- cause: plot clears both live placements and replay reservations
- confidence: sure

## Seeking to a mix drop keeps sibling placement changes that came after it
- where: src/engine/history/seek/places.ts:525 (back)
- scenario: On a taped transport with two mixes, sync, drop the first mix from the transport, then place a subject on the second mix in that same frame and put it inside an around weight’s ball. Sync again and seek to the drop frame by number. The transport restores the first mix and rewinds the tape to before its drop, but the second mix still returns the later placement and its around weight because Places.back keeps the entire frame. The placement should take effect when its call is played again.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: placement rewind uses frame number alone
- confidence: sure

## Seeking to the current frame erases the remaining pause from a replayed rebase
- where: src/engine/history/seek/entry.ts:132 (seekUntold)
- scenario: Follow the grouped-rebase case in test/engine/history/tape/onseek.test.ts: sync at 100, call rebase inside Mix.call, sync at 200 and 250, seek to 0, and sync 150 host ms into replay. The mix is paused at 100 with 50 host ms still to spend. Seek to the current numbered frame. The seek stays on that frame, but clears the remaining gap, so the transport's time and crossing queries cease to include the remaining pause. That frame should keep the recorded pause.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: clears replay gap even when no frame changes
- confidence: sure

## Files read

src/engine/history/seek/entry.ts
src/engine/history/seek/places.ts

<!-- done: 4 findings, files read: 2 -->
