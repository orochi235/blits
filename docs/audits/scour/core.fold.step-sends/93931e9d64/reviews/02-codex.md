## Same-host syncs leave an unbounded send log at one mix time
- where: src/engine/fold/step-sends.ts:122 (trimHeldFrames)
- scenario: With history and a fixed-step sender, pause a mix, then repeatedly sync the same host timestamp and seek the voice between two positions that rebuild it and send on probe. Frames.push keeps the first frame and removes the middle of the same-host run once it fills. firstAt keeps returning the first sequence, so heldThrough skips pruning indefinitely. Even without that shortcut, the scan treats every sequence at or above the first as retained. Each iteration adds send-log entries while frame history stays bounded.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts if exposing the evicted sequence ranges there
- size: function
- cause: treating the first retained sequence as proof that the entire suffix is retained
- confidence: sure

## A pause off the sampling grid never trims its expired send frames
- where: src/engine/fold/step-sends.ts:121 (trimHeldFrames)
- scenario: Pause a history-enabled gridded mix at an exact transport time between grid points. On successive host frames, seek a fixed-step voice between positions that rebuild it and probe a sender. The frame list ages out the earlier frames at the exact pause time, but firstAt looks for the rounded sampling time. If no retained transport frame has that time, the send triples accumulate indefinitely because the normal time cutoff also stands still.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: using a rounded sample timestamp to locate exact transport frames
- confidence: sure

## A coarse sampling grid can evict counts for frames still in history
- where: src/engine/fold/step-sends.ts:94 (trimSendLog)
- scenario: Use a sampling interval longer than history.ms, with a fixed-step sender whose voice is sought and probed on successive transport frames within one grid interval. Once the exact transport clock has advanced by history.ms past the grid point, every count stamped with that grid point compares older than reach. Trimming keeps only the last send frame even when several of the preceding transport frames still lie within history. A seek to one of those frames reads the trimmed-log marker in place of its recorded count and falls back to event timestamps when deciding which sends to suppress.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: comparing sampled timestamps with an exact transport-time cutoff
- confidence: sure

## Files read

src/engine/fold/step-sends.ts

<!-- done: 3 findings, files read: 1 -->
