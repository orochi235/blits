## Repeated backdated edits retain expired stretch versions indefinitely
- where: src/values/motion/laws/chain.ts:27 (insertStretch)
- scenario: Run a tween with a 100 ms history window and commit a retarget at voice time 200. On a long-lived voice, periodically call set on the same subject at voice time 100 and probe to commit the edit. Every edit rebuilds the time-200 stretch and links its previous version through prior. Even when pruning frees older entries from the active chain, the latest stretch keeps every time-200 version and every edit that caused a rebuild, including edits made long before the history window.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts, src/values/motion/motions.ts
- size: design
- cause: prior chains have no history expiry
- confidence: sure

## A second pre-start edit can start from a later set's position
- where: src/values/motion/laws/chain.ts:39 (playingIn)
- scenario: With history enabled, start a linear tween at position 0, commit set(subject, 20, -50), then add to(subject, 100, -100). Reading at voice time -75 starts the new tween from 20 because the first active stretch is the set at -50. Queuing both edits before either commits starts the -100 tween from 0. The original pose is still in the first set's prior link, but playback never considers it as the predecessor of the earlier edit.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/motions.ts
- size: design
- cause: insertion removes the initial pose from predecessor lookup
- confidence: sure

## A release callback can put an unstamped change through the timed commit loop
- where: src/values/motion/laws/changes.ts:319 (commit)
- scenario: Use a staggered tween that freezes before its start and queue an explicit retarget at voice time 0. When the frozen frame commits it, let the duration callback issue one untimed set on the same subject, guarded so it runs only once. The subject is still inside its delay, so frameOf returns NaN and change queues the set without an at. The stamp pass has already run. The next loop iteration treats undefined as a valid due time and installs a stretch with an undefined release time, which becomes NaN in the run buffer. The set must remain waiting or take the current sample time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: timestamping only runs before callbacks can append to the queue
- confidence: sure

## A motion change wakes listeners before it reaches the pending queue
- where: src/values/motion/laws/changes.ts:57 (change)
- scenario: After a sync with a known glide subject, register an onWake listener that uses the patch's read(subject, at) to observe the next position. Call set(subject, 20, at) with an explicit due time. Revive calls stir and delivers the wake before change queues the set. The listener reads the old position, while the same read immediately after set returns 20. A listener that writes a second set at that time is also ordered ahead of the call that woke it.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: revive wakes the mix before the motion write is filed
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 4 findings, files read: 3 -->
