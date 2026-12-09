## A motion callback can create two runs for the same subject
- where: src/values/motion/motions.ts:284 (slot)
- scenario: In a tween's per-subject duration callback, guard a one-time call to that tween's own `to(subject, 20, 80)` before returning 100. Initiate the callback with `to(subject, 30, 200)`. The nested call numbers the subject and queues the 80 ms change. The outer call allocates another slot and replaces the subject's lookup with it, so a read at 100 ms misses the 80 ms change. Dropping the subject releases only the slot still indexed by subject.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: subject lookup precedes reentrant initialization
- confidence: sure

## A live probe applies a sleeping position change before the waking sync
- where: src/values/motion/motions.ts:513 (sample)
- scenario: With lanes disabled, probe a linear tween at its goal of 0, sync a later frame without probing it, and read `mix.inert` to put the mix to sleep. Call `tween.set(subject, 50)` without a time and probe before the next sync. The commit loop leaves the sleeping change pending, but the following `peek` evaluates it at its provisional timestamp. The pose jumps to 50 in the sleeping frame even though the documented release time is the next sync. A direct `tween.read(subject)` also previews the set too early.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: live preview uses the sleeping change's provisional time
- confidence: sure

## Trace planning can mark the wrong tween curve exact
- where: src/values/motion/motions.ts:801 (ahead)
- scenario: Initialize a linear tween at 0, queue a retarget to 100 at voice time 100, then start a trace at voice time 100 before any live probe commits the retarget. Give its duration callback a 100 ms answer for initialization and the planner's first retarget evaluation, then 200 ms for subsequent evaluations. The planner places the landing at 200, while projection samples land at 300. For a trace ending at 400, the planner treats 200–400 as linear, extrapolates across the missing bend at 300, and reports `exact: true`. The planning and projection reads should share one duration for the same release or use sampled fallback.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts
- size: function
- cause: pending stretch evaluated independently by planner and projections
- confidence: sure

## A read ahead starts an unseen motion subject in the live patch
- where: src/values/motion/motions.ts:281 (slot)
- scenario: Cue a scalar tween whose `from` callback reads the subject's current position. Project forward and probe an unseen subject at position 0, then move the subject to 40 and probe it live at the start. The projected fold calls `slot` before the non-live branch in `sample` and writes the first run into the live patch. The live probe starts at 0 instead of 40, and an explicit patch read can see the run even before the first live probe. Trace planning also needs to keep its first-run cache local to the trace, since `ahead` currently seeds the live cache at line 786.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts, src/engine/lanes/keys/moved.ts, src/engine/trace/trace-plan.ts, src/engine/trace/trace.ts
- size: design
- cause: forward reads use live subject initialization
- confidence: sure

## Files read

src/values/motion/motions.ts
<!-- done: 4 findings, files read: 1 -->
