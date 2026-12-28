## A child can miss its natural exit when its owner stops later in the same frame
- where: src/engine/mix/turn-exit.ts:19 (exitBeforeTurn)
- scenario: Start a 30 ms child under a long-running group without history. When the child has played 20 ms, ramp it from rate 1 to -1 over 80 ms and ramp the group from 1 to 0 over 160 ms. The child crosses its end after about 12 ms on the group clock, turns at 40 ms, and returns to 20 ms elapsed when the group stops. A single sync 160 ms later misses the exit because the owner is stopped at the sample. A sync while the child is past its end and the group is still moving starts the fade at the crossing. The frame schedule thus decides whether the child stays live.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: tests the owner's direction at the sample instead of at the crossing
- confidence: sure

## A cross-mix anchor chain can start a voice one sync late
- where: src/engine/mix/each.ts:19 (moveEach)
- scenario: Attach mix A before mix B. On a shared score, cue a voice on A to start at B's voice's start, and cue B's voice to start at a named announcement that has yet to arrive. Announce it at the next frame's time and sync across it. A places while B's voice still has no start, so A stays pending. B then resolves the announcement and starts. Reversing the attachment order lets both start on that frame. The new mark should resolve the chain in either order, as it does when both voices are on one mix.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/place.ts
- size: design
- cause: placement rounds stop at the mix boundary
- confidence: sure

## A paused grid can retain dropped subject records after their frames expire
- where: src/engine/mix/move.ts:667 (forget), src/engine/mix/move.ts:685 (forgetHeld)
- scenario: Use a grid of 100 ms on a history-enabled mix, sync at exact time 150 ms, then set rate to 0. Repeatedly probe a subject on a looping stateful voice and drop it, with host syncs between iterations. The leaving entries are stamped at the sampled time of 100 ms, while the transport ages out the frames in its held run at exact time 150 ms. The sampled-time cutoff stands still, and firstAt(100) cannot identify the first retained frame of the held run. The leaving records keep accumulating for as long as the mix stays paused.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leavings.ts, src/engine/history/seek/restored.ts, src/engine/voice/gone/gone.ts
- size: function
- cause: looks up held frame sequences using the sampled clock
- confidence: sure

## A failed span refit is skipped on sync retry after a child retires
- where: src/engine/mix/move.ts:113 (moveTo)
- scenario: Use a span with a custom fit that redistributes its remaining budget when a child leaves. With history off, let a child finish while another child remains, and have the fit throw once on the smaller child list. Retirement marks the child done and detaches it before asking for the new fit. The move's recovery requeues only non-done voices. Retrying the sync therefore skips the retirement and never requests the interrupted fit, leaving the remaining child on the old layout until an unrelated change causes another fit.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/time/spans.ts
- size: design
- cause: retries voice visits without retaining the unfinished refit
- confidence: sure

## Files read

src/engine/mix/each.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts
src/engine/mix/sent-frames.ts
src/engine/mix/turn-exit.ts

<!-- done: 4 findings, files read: 5 -->
