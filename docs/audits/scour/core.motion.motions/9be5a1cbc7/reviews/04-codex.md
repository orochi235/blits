## Tracing unseen string subjects retains their first stretches in the live patch
- where: src/values/motion/motions.ts:786 (Motions.ahead)
- scenario: Sync a mix with a scalar tween and trace successive string IDs that are never probed live, such as IDs previewed in a virtualized list. Trace planning calls ahead for each ID and writes a run to firsts, whose Store holds string keys strongly. Discarding each trace leaves those runs in the live tween indefinitely, even though the live mix never met the IDs.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts, src/engine/trace/trace.ts
- size: function
- cause: trace planning uses the GPU first-run cache
- confidence: sure

## Trace planning treats a sleeping tween change as already released
- where: src/values/motion/motions.ts:794 (Motions.ahead)
- scenario: Start a 100 ms linear scalar tween at 0 with initial value and goal 0. Probe the subject at voice time 1000 and read `mix.inert`. Queue an untimed retarget to 10 and a retarget to 20 timed at 950. Trace from 1000 to 1200. The planner treats the sleeping retarget as released at 1000 and places the next knot at 1100. Each forward projection releases that retarget at the projection time, so its value at release comes from the timed stretch, which reaches 20 at 1050. The trace samples on opposite sides of 1050, extrapolates a single line across that corner and can label the result exact.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts
- size: line
- cause: ahead uses a dozing change's provisional timestamp
- confidence: sure

## A set made during sleep appears in a motion read before the wake sync
- where: src/values/motion/motions.ts:641 (Motions.read)
- scenario: Probe a settled scalar tween, read `mix.inert` as true, then call the patch's untimed `set(subject, 200)` and call the patch's `read(subject)` before syncing. Read takes the current frame time and sends the pending change through peek. With no wake-time mapping, peek applies the set at its provisional timestamp and returns 200. The set should take effect at the next sync.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts, src/values/motion/laws/changes.ts
- size: function
- cause: read previews a dozing change before it has a wake time
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 3 findings, files read: 1 -->
