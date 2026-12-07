## Reversing a tween leaves its landed status cached at the endpoint
- where: src/values/motion/motions.ts:522 (landed)
- scenario: Play a 100 ms tween to 120 ms and query its handle's landed status. Set the handle's rate to -1 and advance the host clock 70 ms. At voice time 50 ms the tween is moving, but landed still returns true and landsIn returns 0. The rate setter retimes the clock without incrementing seeks, and the cached LANDED bit skips even reading the subject's current time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cache validity assumes voice time never decreases between seeks
- confidence: sure

## A spring can leave its settle range after the landed query has cached it
- where: src/values/motion/motions.ts:535 (landed)
- scenario: Start a scalar spring at 0.09 above its goal, moving outward at 0.09 units/s, with settle 0.1, stiffness 1 and damping 0.1. At time zero the solver snaps the sample to the goal because both values are within settle. By 200 ms the analytical displacement is about 0.106 and the sample is off the goal again, but an initial landed query set LANDED and later queries keep returning true.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an instantaneous displacement and speed check is cached as permanent rest
- confidence: sure

## A motion initialized before cueing takes the long way around an angle
- where: src/values/motion/motions.ts:205 (cuedOn)
- scenario: Create a linear tween from 350 to 10 for a 360-unit angle channel and schedule a later to() on its subject before cueing it. Scheduling initializes the first run while turns is null. Cueing sets turns but leaves the initial target at 10, so the midpoint before the scheduled change is 180 instead of 0 modulo 360. Cueing before scheduling lets aim() unwrap the target to 370.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: channel geometry is installed after the initial stretch is built
- confidence: sure

## Velocity loans retain dropped object subjects
- where: src/values/motion/motions.ts:302 (lend)
- scenario: Cue a spring with replaces and an object subject that receives inherited velocity. Drop the subject and keep the patch for subsequent use. The run is released, but the patch still holds the object as a key in lent. The same velocity is also added again if the released subject later starts afresh on the patch.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: per-subject loans have strong keys and survive release
- confidence: sure

## An easing callback that reads another motion can zero the outer tween's reported velocity
- where: src/values/motion/motions.ts:649 (read)
- scenario: Use a custom linear easing that reads another initialized patch during its evaluation and then returns its input. Read the tween at a fresh interior time. The nested read turns the shared slope switch off in its finally block before the outer easing returns, so the outer tween reports zero velocity even though it is changing at a constant rate.
- evidence: read
- severity: low
- fix: src/values/motion/easing/tweened.ts
- size: function
- cause: nested evaluations do not restore the previous slope setting
- confidence: sure

## A change for a subject outside the voice keeps the handle from landing
- where: src/values/motion/motions.ts:535 (landed)
- scenario: Cue a tween for subjects ['a'], sample 'a' through completion, and call patch.to('b', 20). The patch creates a run and queues a change for 'b', but the voice never samples 'b' to commit it. The handle reports landed as false indefinitely even though every subject the voice reaches is at rest.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/stretch.ts, src/engine/voice/stagger/strays.ts
- size: function
- cause: the landed scan includes subjects outside the owner's reach
- confidence: sure

## landsIn overestimates the wait for a step-start tween
- where: src/values/motion/motions.ts:571 (landsIn)
- scenario: At 250 ms into a 1,000 ms tween with easing { steps: 2, jump: 'start' }, landsIn returns 750 ms. The easing reaches 1 at 500 ms and stays there, so landed can turn true after just another 250 ms. A host using the reported wait misses the first frame at rest.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tween duration is treated as the earliest possible arrival for every easing
- confidence: sure

## A nested wider read makes the outer tween return a different patch's sample
- where: src/values/motion/motions.ts:644 (read)
- scenario: In a scalar tween's custom easing, explicitly read an already initialized five-axis motion. On the first such read, the inner motion replaces the four-axis readScratch object. The outer tween finishes writing into the old buffers it captured before evaluation. MotionPatch.read then reads the new buffers and returns the inner motion's first axis as the outer tween's value.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: function
- cause: a nested evaluation can replace the result buffer before the public read copies it
- confidence: sure

## Seeking into a settled earlier stretch reports that the motion is still moving
- where: src/values/motion/motions.ts:540 (landed)
- scenario: With enough history to retain both stretches, finish a 100 ms tween, retarget it at voice time 300 ms and let that change commit. Seek the handle to voice time 200 ms with state kept. The sample plays the first stretch at its settled endpoint, but landed returns false because the latest stretch starts at 300 ms, even though neither stretch has a queued change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the landed query inspects only the latest stretch
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 9 findings, files read: 1 -->
