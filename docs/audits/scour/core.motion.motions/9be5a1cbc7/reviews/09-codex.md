## Trace planning skips timed-by-creation changes after a pre-cue change
- where: src/values/motion/motions.ts:798 (ahead)
- scenario: Queue an untimed change on a linear 100 ms tween before cueing it. Cue it at mix time 0, sync to 50 without probing the subject, then queue another untimed change for that subject. Trace the subject from 60 to 170. The first change has no finite creation time, but the second does. The planner stops at the first change and reports the original stretch ending at 100, while projection skips the first change and starts a new stretch at 50 that ends at 150. The trace can miss that endpoint and mark the resulting lines exact.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts
- size: function
- cause: stopping at an unstamped change instead of checking the remaining queue
- confidence: sure

## Trace planning puts a sleeping retarget at its old time
- where: src/values/motion/motions.ts:797 (ahead)
- scenario: Probe a settled 100 ms linear tween from 0 to 0 at mix time 100 and read inert as true. Retarget to 20 without a time, then retarget to 10 explicitly at voice time 50. Trace from 110 to 220 before syncing. The planner puts the sleeping retarget at 100 and predicts a breakpoint at 200. Each projection applies the explicit retarget and releases the sleeping retarget at the projected instant, so the sampled pose follows the explicit stretch until it ends at 150. The trace misses that breakpoint and can claim an incorrect line is exact.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: using the stored time of a dozing change as a fixed release time
- confidence: sure

## A live probe can apply a sleeping set before the waking sync
- where: src/values/motion/motions.ts:513 (sample)
- scenario: Probe a settled tween at 200 ms, read inert as true, and call an untimed set to 25. Probe again before syncing. The dozing branch calls peek, which applies the set at its stored time and displays 25 immediately. The public set contract says a change made in this sleep takes effect on the next sync.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/laws/chain.ts
- size: function
- cause: live preview uses the placeholder time for a sleeping change
- confidence: sure

## A nested initialization can allocate two slots for the same subject
- where: src/values/motion/motions.ts:284 (slot)
- scenario: A tween's per-subject duration callback queues a one-time second retarget for the subject it initializes, with a guard so it queues only on the outer call. The nested retarget creates the subject's first slot and queues its change there. When the original initialization returns, it gives that subject another slot. Subsequent probes find the second slot and miss the nested retarget even though its change is still pending in the first slot.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: slot lookup is not rechecked after user callbacks
- confidence: sure

## Read reports a changing velocity before a stretch starts
- where: src/values/motion/motions.ts:640 (read)
- scenario: After a linear 0-to-10 tween with a 100 ms duration has met a subject, read it at voice time -50. Neighboring times all have value 0, but read reports 100 units per second because the position solver clamps progress to 0 and the slope calculation then measures the right-hand slope at release. The velocity of the held value before release is zero.
- evidence: read
- severity: low
- fix: src/values/motion/easing/tweened.ts
- size: line
- cause: slope is evaluated at clamped progress before release
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 5 findings, files read: 1 -->
