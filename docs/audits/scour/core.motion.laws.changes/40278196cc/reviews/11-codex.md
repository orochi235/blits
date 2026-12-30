## A sleeping write loses its pre-stagger time when recorded
- where: src/values/motion/laws/changes.ts:94 (change)
- scenario: Use an unread staggered subject whose local time is -100 when an untimed set is made in a sleeping mix. Project the recorded call on a tape path before it has a recorded wake, then let it wake after 150 ms of voice advance. Live wake uses firstUnclamped and places the set at 50 ms. The recorded copy keeps only firstAt (0), so the projected wake places it at 150 ms. A read at voice time 75 sees the old value on that projected path.
- evidence: read
- severity: medium
- size: line
- cause: the tape copy drops firstUnclamped
- confidence: sure

## A later same-time set can lose to an earlier wake on another clock
- where: src/values/motion/laws/chain.ts:58 (wakeOrder)
- scenario: Play a tween on two independent mixes with lanes disabled and the same subject. On A, after many frames, queue an untimed set to 10 while asleep and sync to wake it at voice ms 2000. Leave the change pending by omitting the probe. Now cue the patch on B and probe at voice ms 0 so B has met the subject, then set it to 20 explicitly at voice ms 2000. B has a lower frame number, so the queue puts the later set before A's wake and reads 10 at 2000. A's wake had already joined the queue when the new set was made, so the later set should win.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: tie ordering compares frame numbers from independent clocks
- confidence: sure

## A backdated release callback can read a later committed stretch instead of its predecessor
- where: src/values/motion/laws/changes.ts:143 (peekStretch)
- scenario: With history keeping the initial stretch, land a linear tween's 200 ms retarget, then queue a set backdated to 80 ms. In that set's duration callback use p.read(subject, 250). The nested preview starts on the 200 ms stretch, then land stops at the releasing 80 ms set and returns the 200 ms stretch anyway. The callback sees the later retarget although the release callback rule gives it the stretch preceding the in-progress set.
- evidence: read
- severity: medium
- size: function
- cause: the guard stops pending releases without limiting the committed chain to the predecessor
- confidence: sure

## Repeated corrections of a current stretch keep every version in RAM with a history store
- where: src/values/motion/laws/chain.ts:30 (insertStretch)
- scenario: With a finite in-memory history window and a history store, commit a retarget at voice ms 1000, then repeatedly set its start earlier at 900 ms and probe, as a host issuing corrections can do. The 1000 ms stretch stays current. Each correction links another full version onto that current stretch. A store makes versionsFrom return negative infinity, so advance never removes those links, and the paging pass only emits stretches that leave the run. The live stretch accumulates versions indefinitely even after the frames that need them have left the in-memory window.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts, src/engine/voice/gone/lives.ts, src/engine/history/unpage.ts
- size: design
- cause: version history is attached to a live stretch with no separate paging
- confidence: likely

## Files read
src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 4 findings, files read: 3 -->
