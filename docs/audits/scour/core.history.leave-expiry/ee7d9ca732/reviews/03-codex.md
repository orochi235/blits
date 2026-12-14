## Failed paging can erase a previously archived subject life on retry
- where: src/engine/history/sent-pages.ts:48 (pageSent)
- scenario: A stepped subject sends, is dropped, and sends again when probed in the same numbered frame. Stop probing until its first life expires and pages, then drop it again. When the second leaving expires, let its patch's pack callback throw once. Preparing the second life's send row deletes the saved first-life entry before that callback runs. The leaving survives the aborted batch, but the retry overwrites the frame's store key with the second life alone. A later prepare loses the first life's send count. The saved entry should survive until the combined row is written.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/fold/step-sends.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: cross-life paging bookkeeping commits before the store write
- confidence: sure

## Projecting a recorded glide can resample its bounds after a later push
- where: src/engine/history/then.ts:34 (sampleThen)
- scenario: Cue a glide from 0 with edge 'stop', ms 1000, and a bounds callback returning [0, limit]. Set limit to 10, push at velocity 100, and keep the frame at 200 ms where the glide has stopped at 10. Then widen limit to 100 and apply another push in a later frame. Project the 200 ms frame. Filtering out the later push shortens the chain, so sampleThen relands the first push and calls the bounds callback with the current limit. The historical projection moves beyond 10 even though the retained first stretch already contains the original edges and gave 10 live.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: filtering a future stretch rebuilds already recorded releases
- confidence: sure

## Idle paused syncs leave expired subject records in memory
- where: src/engine/history/leave-expiry.ts:56 (expireLeavings)
- scenario: Pause a mix with history and a still-playing voice, drop previously probed subjects, and sync once to consume the drop's pending work. Keep syncing with advancing host time and no further work. Once enough old held frames have aged out, their leaving records still retain the subjects and their patch state. The idle held-frame path only calls forgetGone, and the leaving registry is swept through forget on a mix move. The records should be released once the paused frame cutoff passes them, even if the mix remains paused.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/move.ts
- size: function
- cause: leaving expiry only runs when the mix moves
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/sent-pages.ts
src/engine/history/then.ts

<!-- done: 3 findings, files read: 4 -->
