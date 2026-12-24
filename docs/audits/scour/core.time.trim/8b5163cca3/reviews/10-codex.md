## Waking a rate write moves the date of an earlier seek
- where: src/engine/time/stints.ts:345 (wokeStints)
- scenario: Seek a running voice during a frame and then change its rate at the same sampled mix time after the mix has gone to sleep. On the next sync only the rate stint moves, but its inherited soughtBy also moves because it equals the old sampled time. The latest-seek date should still identify the seek on the preceding stint. This is the same frame/sleep split that the dozedStints check already handles for the stint's own since.
- evidence: read
- severity: low
- size: function
- cause: timestamp equality conflates a live seek with a sleeping seek
- confidence: sure

## Trimming can erase a reverse-started voice's last forward mark crossing
- where: src/engine/time/trim.ts:67 (trimmed), src/engine/time/trim.ts:277 (endings)
- scenario: Cue a looping 1,000 ms patch running backward from elapsed 9,500 with a mark at 500. Run back to 3,400, turn forward, and increase the rate partway up so that only the faster stint crosses elapsed 3,500. Run backward again to 3,300, then turn forward and make enough distinct rate writes to trim the old crossing while still short of 3,500. The mark still refers to the last forward crossing of 3,500. The backwards scan used to pin that crossing stops on the recent below-mark leg. The historical faster stint established no new elapsed maximum and can be discarded if the earlier slower clock stays inside the allowed range, so the mark lookup loses the actual crossing and can fall back to a future one.
- evidence: read
- severity: medium
- size: function
- cause: last-below scan used for a last-forward-crossing query
- confidence: likely

## A reconstructed owned stint loses the range of a write made while its owner ran backward
- where: src/engine/time/stints.ts:163 (stintsBy)
- scenario: Write a child's rate while its owner runs backward and save the controls to a history store. The stint originally applies from negative infinity, so it continues to apply as the owner runs back below the local time of the write. If the stint has since been compacted into a neighbor and the store restores that saved count, stintsBy appends the saved clock with from set to its finite clockBoundary. A historical lookup below that boundary falls through to an older clock. The restored rate write should retain its backward applicability. The allowed approximation of old clock dates does not require treating an explicitly restored rate write as a forward-only change.
- evidence: read
- severity: low
- fix: src/engine/voice/voice.ts
- size: design
- cause: saved controls omit the stint's applicability boundary
- confidence: likely

## Trimming a child's clock can throw on a long owner history
- where: src/engine/time/trim.ts:222 (breaksOf)
- scenario: Keep an hour of history and drive an owner's rate every frame at 60 Hz. Have an owned looping voice accumulate its own clock writes before the current history window, then resume changing its rate until it trims that old prefix. The owner's retained window alone can contain about 216,000 stints. changesOf emits an entry for every finite write time, and spreading that array into push can exceed the JS engine's function-argument limit and throw RangeError from the child's rate write. Collecting those changes should work regardless of the number of retained writes.
- evidence: read
- severity: medium
- size: line
- cause: history-sized array spread into a function call
- confidence: sure

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 4 findings, files read: 3 -->
