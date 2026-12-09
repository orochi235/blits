## A nested change to the same subject allocates a second run and hides the first change
- where: src/values/motion/motions.ts:281 (slot)
- scenario: Use a tween from 0 to 10 with a duration callback that, on its first invocation, calls `p.to(subject, 30, 100)` and then returns 100 ms. Start the subject with `p.to(subject, 40, 200)`. The inner call creates a slot and queues the 100 ms retarget. The outer call resumes and creates another slot for the same subject, overwriting its lookup. `p.read(subject, 150)` reads 10 on the second run instead of 20, halfway through the inner retarget. Nested motion changes from a duration callback are already exercised in `test/values/motion/motion-initialization.test.ts` with two subjects.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: line
- cause: slot lookup predates reentrant initialization
- confidence: sure

## A direct motion read applies a set made during sleep before the waking sync
- where: src/values/motion/motions.ts:615 (read)
- scenario: Cue a linear tween from 0 to 0 with a 100 ms duration, sync and probe the subject at 1000, and read `mix.inert` as true. Call `p.set(subject, 50)` with no time, then `p.read(subject)` before syncing again. The owner marks the set as dozing, but `read` passes it to `peek`, which takes its provisional time of 1000 and returns 50. The latest frame should still read 0. The documented sleep rule schedules this set at the next sync, where a sync at 2000 should first show 50.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/laws/chain.ts
- size: function
- cause: direct read counts provisional timestamps as due
- confidence: sure

## A GPU-prepared first run ignores velocity inherited by a later replacement cue
- where: src/values/motion/motions.ts:344 (lend)
- scenario: On a GPU mix, cue a glide with zero initial velocity for a named subject, register the subject and render the channel on the GPU without calling the CPU probe. GPU numbering caches its first run without assigning it a motion slot. Retire that voice, then cue the same patch again for the subject with `replaces` pointing at a moving voice. The cue accepts the subject as fresh and lends it the outgoing velocity, but both GPU numbering and a subsequent CPU sample reuse the cached run with velocity 0. The new glide should start with the outgoing velocity added in. Retiring the first voice detaches its mirror without releasing the cached first run.
- evidence: read
- severity: medium
- fix: src/gpu/numbering.ts
- size: function
- cause: velocity loans do not invalidate prepared first stretches
- confidence: likely

## Files read

src/values/motion/motions.ts

<!-- done: 3 findings, files read: 1 -->
