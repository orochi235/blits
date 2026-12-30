## Projecting the wake frame advances followers through time the mix slept
- where: src/engine/mix/signals/follow.ts:35 (gapOf)
- scenario: Use the inert-signal test setup with a held pose weighted by slew(level(0), { riseMs: 100 }). Probe at 200 ms, read inert so the mix sleeps, then set the level to 1. Before syncing again, project to 60,000 ms and probe the same subject. The projected follower uses the last live wake note and advances to 1. The actual sync at 60,000 ms records a wake at that timestamp, so the live probe still reads 0. Both reads of the wake frame should exclude the sleeping interval. The same gap calculation drives lag.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/mix/signals/signals.ts
- size: design
- cause: projection inherits live wake notes without modeling its own wake
- confidence: sure

## An unread lane fill shortens the next blend selector sample gap
- where: src/engine/mix/signals/blend.ts:243 (blended)
- scenario: Warm up a laned blend whose selector returns setting.dt / 100. Probe subjects A and B at 16 ms, then at 32 ms probe only A so the lane fill also samples B provisionally. Probe B again at 48 ms. The blend uses B’s 32 ms fill as its previous sample and gives its selector a 16 ms gap. B’s last confirmed sample was at 16 ms, so the selector should receive 32 ms, as it does with lanes off. The member records track provisional samples, but the blend’s separate timestamp bypasses that check.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: design
- cause: blend cache commits timing before indirect lane samples are confirmed
- confidence: sure

## A paused lag can leave its explicit starting value without elapsed time
- where: src/engine/mix/signals/follow.ts:192 (lag)
- scenario: On a paused mix, use lag over a constant 0.5 input with from: 0.48, riseMs: 100, and floor: 0.05. Probe the subject on two frames at the same mix timestamp. The first sample returns 0.48 as requested, but the second snaps to 0.5 because the floor check runs even after a zero-length step. With the same input and no elapsed mix time, the follower should still give the starting value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: settling threshold applied to a zero-length step
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts
<!-- done: 3 findings, files read: 4 -->
