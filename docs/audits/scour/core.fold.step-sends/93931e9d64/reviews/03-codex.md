## Repeated syncs at one paused timestamp can grow the send log without bound
- where: src/engine/fold/step-sends.ts:121 (trimHeldFrames)
- scenario: Pause a mix with history, keep an earlier frame at that mix time, then repeatedly sync at the same host timestamp and seek and probe a fixed-step voice so it logs a rebuild or a send each frame. Frames.push caps the repeated-host-time suffix while the earlier frame stays. The first retained sequence never changes, so trimHeldFrames skips the expired frames on every pass. Even without the heldThrough shortcut, its sequence comparison treats every frame after the first as retained. Mix time is stationary, so the time-based trim cannot bound the log either.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: function
- cause: oldest retained sequence used as a proxy for frame membership
- confidence: sure

## A sampling grid can make the send log discard counts for reachable frames
- where: src/engine/fold/step-sends.ts:74 (logSend), src/engine/fold/step-sends.ts:93 (trimSendLog)
- scenario: Use a 100 ms sampling grid and a 20 ms history window. Seek a stateful fixed-step handle forward and probe it on successive syncs at exact mix times 45, 50 and 55 so each frame records steps that sent. The frame times are distinct and all remain in history at 55, but the send entries all have the sampled time 0. The time-based trim compares those entries to a reach of 35 and drops the counts for the earlier frames. Restoring frame 50 then lacks its actual count for suppressing duplicate sends. The same timestamp mismatch can skip paused-frame pruning altogether when a pause falls between grid boundaries and no frame exists at the sampled time.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/unpage-voice.ts
- size: function
- cause: sampled pose time used for transport-frame retention
- confidence: likely

## Files read

src/engine/fold/step-sends.ts

<!-- done: 2 findings, files read: 1 -->
