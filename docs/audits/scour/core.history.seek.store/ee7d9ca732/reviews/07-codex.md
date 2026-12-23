## A sampling grid can expire a dropped subject's index while earlier frames are still seekable
- where: src/engine/history/seek/places.ts:266 (prune)
- scenario: Use a mix with a 100 ms sampling grid and a 100 ms history window. Record a frame at mix time 150 with a positioned subject, then drop it at 170. The drop is stamped at sampled time 100. At mix time 220, the transport still retains frame 150, but prune compares the drop's sampled time 100 to the transport's retention boundary 120 and releases the index. Seeking back to frame 150 cannot restore the subject's spatial registration, so an around signal reads zero where the positioned subject should still contribute. The same comparison can discard a placement that a retained earlier frame should undo.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/voice/drop.ts, src/engine/mix/move.ts
- size: design
- cause: placement history compares quantized sample times with transport frame retention
- confidence: sure

## Projected placement can borrow a plotted subject's occupied index
- where: src/engine/history/seek/places.ts:187 (withPlace)
- scenario: Record place(A) taking index 0, seek to before that call, and plot only B at the center of an around ball. Plot replaces the live index list without recording a tape call. Project past the saved place(A) call. withPlace assigns A the recorded index 0, so both subjects read B's position. Playing the same call forward uses replayPlace, finds index 0 occupied, and allocates A a different index with no position. The projected and replayed placement should resolve the conflict the same way.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: design
- cause: projected placement bypasses replay's index allocation
- confidence: sure

## Files read

src/engine/history/seek/masked.ts
src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 2 findings, files read: 3 -->
