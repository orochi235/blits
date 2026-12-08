## A silent crowd motion can hide a retarget on its first audible probe
- where: src/engine/lanes/crowd/crowd.ts:460 (rows)
- scenario: Establish a numbered, cached single-subject tween, set its voice weight to 0, and probe it from the crowd on a new frame. Before the next probe in that frame, queue a past-timed retarget and set the weight back to 1. The closed-stretch path stamped the silent fill as a sample. On the refill, move calls settle, which puts that old value on the subject record as a same-frame delta and reuses it. The general path has no delta from the silent probe and applies the due retarget on the first audible one.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts, src/engine/lanes/crowd/bare.ts
- size: function
- cause: zero-weight fills marked as sampled
- confidence: sure

## Crowd keys and motion signals receive an increasingly stale dt
- where: src/engine/lanes/crowd/crowd.ts:360 (rows)
- scenario: Cue a single-subject numeric keys voice with a weight signal that returns Math.min(1, setting.dt / 100), then probe the subject every 16 ms. Once the crowd supplies the pose, neither its flat keys path nor its fallback keys path updates the record's probed time after calling the signal. The signal's dt grows from the last general read, so the contribution grows from 16% toward 100% even though the subject is read every 16 ms. Cached crowd motion rows have the same gap. The ordinary keys and motion lanes advance the record after a signal read.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: function
- cause: signal reads leave the record timestamp stale
- confidence: sure

## A NaN signal weight poisons the crowd's cached motion fold
- where: src/engine/lanes/crowd/crowd.ts:462 (rows)
- scenario: Give a named tween on a sum channel a level signal. Probe it at weight 1 until its stretch is cached, set the level to NaN, and probe in the next frame. The closed-stretch crowd path passes the NaN weight through its <= 0 guard and adds sample × NaN to the channel. The general path treats the weight as silent, leaving the rest value and any other voices' contributions intact.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: line
- cause: guard accepts unordered weights
- confidence: sure

## A retarget queued during a fill can be missed by a later crowd row
- where: src/engine/lanes/crowd/crowd.ts:171 (Crowd.restale)
- scenario: On a new frame, an earlier stateless patch queues a retarget due at the current voice time for a later, already cached single-subject tween. The crowd's stale pass has already run. The later row retains Flag.BARE even though the retarget marks it stale, so it folds the old stretch and never takes the current fill's pending-motion path. In voice order on the general path, the later tween would commit the change on its first read. The fill also records the updated motion version, so another probe in that frame can reuse the stale fold.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: function
- cause: invalidated stretch remains eligible for cached sampling
- confidence: likely

## Files read

src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts

<!-- done: 4 findings, files read: 4 -->
