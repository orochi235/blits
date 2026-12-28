## A voice paused at its frozen end stays in the every-frame queue indefinitely
- where: src/engine/voice/due.ts:270 (dueOf)
- scenario: Cue a finite voice with `freeze: 'after'`, sync through its end, then set its handle's rate to 0 while other voices keep playing. Its clock is still at or past the end and retains its forward direction. Each sync takes and refiles it as due every frame because `voice.rate <= 0`. There is no clock or lifecycle change to process until a control write, a new stagger, or an independently timed event. Pausing a batch of frozen voices thus puts the entire batch back on the per-frame path for as long as it remains paused.
- evidence: read
- severity: low
- fix:
- size: function
- cause: zero target rate treated as backward travel
- confidence: sure

## Timed fades can remain active at their recorded deadline
- where: src/engine/voice/due.ts:257 (dueOf), src/engine/voice/due.ts:247 (dueOf)
- scenario: On an awake mix at time 100, fade a playing voice over 16.1 ms and sync at 116.1. The queue takes it at `100 + 16.1`, and the fade records the same end time, but the visit tests `116.1 - 100 >= 16.1`. The subtraction returns 16.099999999999994, so the handle stays fading and its completion waits for a later sample. A subject fade started at the same time also stays attached at its deadline. On a grid this can delay cleanup by a whole cell. The visit should use the same end timestamp as the queue and the recorded fade.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts
- size: function
- cause: different floating-point comparisons for scheduling and completion
- confidence: sure

## A large batch of owned voices raises the stale-entry budget of an unrelated heap
- where: src/engine/voice/due.ts:201 (DueQueue.pruneEvery)
- scenario: Play a large group of owned voices, let them all retire, then cue one long standalone voice and update its rate on successive frames. The group's every-frame list raised the heap's shared pruning threshold, and pruning the empty every-frame list leaves that threshold high. With no earlier deadline to pop, the standalone voice accumulates stale heap entries up to the old group's threshold. Those entries can grow the heap's backing arrays, which stay at that capacity even after pruning. Each queue's pruning threshold should track its own live entries.
- evidence: read
- severity: low
- fix:
- size: design
- cause: shared pruning threshold for independent queues
- confidence: sure

## Files read

src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 3 findings, files read: 2 -->
