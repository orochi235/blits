## A backdated set inherits a target from a change that has not happened yet
- where: src/values/motion/laws/chain.ts:16 (insertStretch)
- scenario: With history enabled, start a linear 100 ms tween from 0 to 0. Commit `to(subject, 100, -50)`, then issue `set(subject, 20, -100)`. A read at voice time -75 now returns 40 because the set inherits the later target 100. Book both changes before the first probe and the same read returns 15 because the set inherits the original target 0. The two explicitly timed changes should give the same answer whether a probe landed the later one in between.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: design
- cause: the original starting condition is removed from predecessor selection when the first negative-time change lands
- confidence: sure

## Rewinding a queued change releases unrelated retained tweens again
- where: src/values/motion/laws/changes.ts:209 (cut)
- scenario: With history and a tape, probe a linear tween from 0 to 0, then commit a retarget to 100 at voice time 100 with a per-subject duration of 1000 ms. Probe at time 200 and save that frame (value 10). Later change the duration callback's external setting to 100 ms and queue a future retarget. Seek to the saved frame. Dropping the future queued retarget makes cut collapse even the unchanged committed chain to its seed and requeue the retained retarget. The next probe releases it with the new 100 ms duration and reports 100 at the saved frame, which should still show 10.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: removing a pending entry also discards retained release snapshots
- confidence: sure

## Repeated backdating retains every version of the current stretch past the history horizon
- where: src/values/motion/laws/chain.ts:25 (insertStretch)
- scenario: Keep a tween voice alive with a finite history window. Commit a target at voice time 200, then repeatedly revise its earlier pose with an explicit set at 150 and probe as mix time advances. Each revision rebuilds the time-200 stretch and links to its previous version. The newest stretch stays current, so it retains every old version and its change even as pruning removes old stretches from the main chain and their frames expire.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: pruning drops old timeline entries but does not shorten their retained version chains
- confidence: sure

## A probe before wake starts a sleeping retarget on a new subject too early
- where: src/values/motion/laws/changes.ts:72 (change)
- scenario: Cue an unrestricted linear 100 ms tween from 0 to 0. Probe subject A at time 1000 and let the mix become inert. Retarget a never-probed subject B to 10 without an explicit time, then probe B before another sync. That probe commits the change at 1000 because it was excluded from sleep handling. Sync at 2000 and probe B again. B is already at 10, but a retarget made during sleep should start at the waking sync and show 0 there.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts, src/engine/history/tape/project.ts
- size: design
- cause: sleep handling requires an already-known subject time
- confidence: sure

## A motion write from onWake overtakes the write that woke it
- where: src/values/motion/laws/changes.ts:57 (change)
- scenario: After a sync, register a one-shot `onWake` listener that calls `p.set(subject, 20, 100)` on a cued glide. Call `p.set(subject, 10, 100)` from the host. The outer change's revive call stirs the mix and invokes the listener before the outer set is queued or recorded. At voice time 100 the pose is 10, because the outer set landed after the listener's set. The wake listener's later write should win, as it does for handle writes covered by test/engine/voice/handle.test.ts.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: synchronous wake notification before queue and tape updates
- confidence: sure

## A projection reverses two sleeping sets when the voice seeks back between them
- where: src/values/motion/laws/chain.ts:67 (dueBy)
- scenario: Probe a settled motion at voice time 1000 and let the mix sleep. Call an untimed `h.set(subject, 10)`, seek the voice back to 500, then call an untimed `h.set(subject, 20)`. Both writes move to the same voice time on wake. A forward projection breaks the tie by the pending queue's original time order (500 before 1000) and ends at 10. A real sync requeues sleeping writes in call order and ends at 20.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: equal-time sleeping writes use the old queue order instead of wake order
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 6 findings, files read: 3 -->
