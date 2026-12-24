## Trimming loses the last arrival at a freeze endpoint when the clock pauses exactly there
- where: src/engine/time/trim.ts:281 (endings)
- scenario: On a stateful voice with a 300 ms span and freeze-after enabled, run at rate 1 to elapsed 400, run back at −1 to elapsed 250, pause for 100 ms, then run at rate 1 to exactly 300 and pause again. Seek to 350 with state kept, then alternate positive rates each frame until the old clocks are trimmed. The backward scan pins the plateau at 300 and stops. The clock that actually ran from 250 to 300 can then be discarded because the preceding pause would read 250 throughout that leg. Arrival should still be dated to the second crossing, at mix time 700 in this sequence. After trimming the plateau jumps in from a clock still reading 250, and the seek to 350 starts at equality, so neither supplies that crossing to the freeze reader.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inclusive zone minimum used as a strict backward-scan cutoff
- confidence: sure

## Trimming a child's clocks can throw when its owner has a long history
- where: src/engine/time/trim.ts:222 (breaksOf)
- scenario: Give a mix an hour of history and alternate two positive rates on both an owner and its child every 60 Hz frame. Once the history window starts passing the earliest child writes, a child trim scans the owner's roughly 216,000 still-protected writes. Each produces a change, and passing the array as arguments to push exceeds V8's call argument capacity. The child's rate write throws during trim instead of completing with the retained history.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: history-sized array spread into call arguments
- confidence: likely

## The oldest history entry can leave a child clock used later in that same window unprotected
- where: src/engine/time/stints.ts:204 (trim)
- scenario: Under a forward owner, let a child reach elapsed 400, run it back to 250, pause it, run it from 250 to 300 on a new clock, and pause it at 300. Reverse the owner into the 250-to-300 clock, then turn the owner forward again and make many child rate writes. Arrange for history's oldest retained control to be from the pause at 300, just before the owner's reversal. Its stint number is greater than that of the 250-to-300 clock, so trim considers that clock disposable even though the later rewind is still inside history. It can drop the clock because the pause at 250 would read 250 on both traversals, neither setting a record nor reading below the real legs. A projection from a recorded frame just before the owner crosses back into that clock then switches straight to the pause at 250 instead of following the 250-to-300 clock as it did live.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: assumes the running stint number cannot decrease after the oldest retained control
- confidence: likely

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 3 findings, files read: 3 -->
