## Seeking one mix can leave the effect of its removed change in a shared motion
- where: src/values/motion/laws/changes.ts:247 (cut)
- scenario: Share a 100 ms linear tween initially at 0 between two mixes with independent clocks. Let mix A own and commit a set to 40 at voice time 100, then cue a newer voice on mix B and commit its retarget to 100 at voice time 200. Seek A back before the set. The cut removes A's set, but B's retarget still starts at 40. B's change should remain and start at 0, the value at 200 in the surviving timeline. A frame projection using the same filter also keeps the baked start.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts, src/engine/history/then.ts
- size: design
- cause: filtering releases preserves values derived from removed predecessors
- confidence: sure

## A sleeping edit can overtake a later edit made on another mix
- where: src/values/motion/laws/chain.ts:58 (wakeOrder)
- scenario: Share a tween between two independently clocked mixes. After many syncs on A, let A sleep, queue a set to 10, and wake A without probing this subject so the set remains queued at voice time T. On B, with only a few frames, meet the subject on the newer voice before T, then set it to 20 explicitly at T. A's larger wake sequence sorts its set after B's later set. The value at T is 10 instead of 20. Independent mixes' frame numbers do not establish order.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: comparison of frame numbers from independent clocks
- confidence: sure

## The tape loses the stagger offset of a sleeping edit
- where: src/values/motion/laws/changes.ts:94 (change)
- scenario: While a mix sleeps, set an unread subject whose stagger leaves it 100 ms short of starting. The live change stores firstAt = 0 and firstUnclamped = -100. Project from a tape frame before the write through a hypothetical wake 150 voice ms later, with no recorded wake yet. The tape copy has only firstAt, so motionWakeAt schedules the set at voice time 150 instead of 50. A probe at the wake then sees the old value instead of the set.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: tape copy omits firstUnclamped
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 3 findings, files read: 3 -->
