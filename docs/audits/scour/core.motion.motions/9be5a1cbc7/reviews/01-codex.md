## Landed status survives playback back into a moving stretch
- where: src/values/motion/motions.ts:534 (landed)
- scenario: Run a 100 ms linear tween past 100 ms, query its handle's landed status, then set the active voice's rate to -1 and advance the mix until its voice time is 50 ms. Its value moves back toward the start, but the cached LANDED flag still makes the handle report landed. A rate change does not increment the seek counter.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached landing invalidated only by seeks and run writes
- confidence: sure

## An easing that touches its endpoint early leaves landed status stuck true
- where: src/values/motion/motions.ts:543 (landed)
- scenario: Sample a 100 ms tween with a custom easing that reaches 1 at progress 0.5, dips below 1, and finishes at 1. Asking whether it has landed at 50 ms caches true because the evaluator reports zero distance left at that instant. At 75 ms the tween visibly moves again while the handle still reports landed. The same cache failure occurs when a lightly damped spring briefly meets both settle thresholds near a turning point, then leaves them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: instantaneous arrival cached as permanent completion
- confidence: sure

## Cueing an angle does not shorten the path of an existing stretch
- where: src/values/motion/motions.ts:207 (cuedOn)
- scenario: Create a tween from 350 to 10 and call its public set or to method with a future timestamp before the cue. That call creates the initial stretch while turns is null. Cue it on a 360-degree angle and read it before the scheduled change. Its first stretch heads through 180 degrees instead of crossing zero along the 20-degree arc.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: channel turns set after stored targets have been resolved
- confidence: sure

## Landed checks ignore an older stretch that is playing after a seek
- where: src/values/motion/motions.ts:540 (landed)
- scenario: With history retaining the old stretch, let a 100 ms tween finish, retarget it at voice time 500 ms, and sample the retarget. Seek the voice to 300 ms with state kept. Sampling shows the first tween at its completed target, with no change pending. The handle reports false solely because the newest stretch starts after 300 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: checks the latest stored run instead of the stretch playing at the requested time
- confidence: sure

## An undamped subject can hide a pending change from landsIn
- where: src/values/motion/motions.ts:589 (landsIn)
- scenario: Sample two subjects of a drift moving at 1 unit per second and queue a future push of 0 for the second. The query returns Infinity immediately for the first subject, skipping the second subject's pending change. The documented answer with a change waiting is 0. Reversing the order in which the subjects were first sampled gives that answer.
- evidence: read
- severity: low
- fix:
- size: line
- cause: infinity short circuit bypasses pending-change detection
- confidence: sure

## A fresh stretch can reuse replacement velocity after the subject is released
- where: src/values/motion/motions.ts:309 (withLent)
- scenario: Cue a replacement glide whose own velocity is zero while the old voice moves at 100 units per second. After the replacement has sampled, fade that subject out and bring it back via the patch's set method. Release forgets its run, but the fresh run adds the original 100 units per second again. The old voice is already gone and the new life should start from the patch's own velocity. The same map also keeps object keys strongly reachable through a retained patch after release.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: cue-time velocity saved beyond the subject's initial life
- confidence: sure

## A nested wider read can make an outer read return the nested value
- where: src/values/motion/motions.ts:645 (read)
- scenario: From a scalar tween's custom easing, read an initialized five-axis spring while the common read scratch is still four axes wide. The spring replaces readScratch. The outer tween writes into its captured old arrays, then the public MotionPatch.read reads the new arrays and returns the spring's first axis as the tween value and velocity.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: function
- cause: result buffers selected again after executing user callbacks
- confidence: sure

## A nested read can turn off the outer tween's velocity calculation
- where: src/values/motion/motions.ts:655 (read)
- scenario: Read a tween at its midpoint with an easing function that reads a separate spring before returning its input. The nested read leaves sloped(false) installed. Once easing returns, the outer tween skips its slope calculation and returns zero velocity for a linear tween in flight.
- evidence: read
- severity: low
- fix: src/values/motion/easing/tweened.ts
- size: function
- cause: global slope flag reset instead of restored
- confidence: sure

## A failed first stretch can set the axis count permanently
- where: src/values/motion/motions.ts:281 (fresh)
- scenario: Ask a vector tween to start a two-axis subject whose duration callback returns 0. The call throws, and no slot is created, but the patch has already fixed its axis count at two. Retry after fixing the subject's data to provide three-axis values and a valid duration. The otherwise unused patch rejects the corrected input.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shape state published before duration and edges are validated
- confidence: sure

## Trace plans an unmet tween using a discarded first stretch
- where: src/values/motion/motions.ts:795 (ahead)
- scenario: Trace an unprobed subject from voice time 0 to 300 ms on a linear 0-to-100 tween whose duration supplier returns 100 ms on its first call and 250 ms thereafter. Planning calls fresh and records the 100 ms endpoint. Projection sampling calls fresh again because the plan's stretch was discarded. The interval from 100 to 300 ms is treated as straight and its samples at roughly 167 and 233 ms extrapolate to 120 at 300 ms, where the tween actually holds 100.
- evidence: read
- severity: low
- fix:
- size: function
- cause: planning and projection initialize the same subject independently
- confidence: likely

## Files read

src/values/motion/motions.ts

<!-- done: 10 findings, files read: 1 -->
