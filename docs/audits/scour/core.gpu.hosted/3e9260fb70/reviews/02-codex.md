## A hosted shader runs keep initializers before handing the voice back to the CPU
- where: src/gpu/hosted.ts:106 (Hosted.setting.keep)
- scenario: While a new shader kernel compiles, its JS fallback calls `setting.keep(owner, init)` to allocate a subject-local helper, as the stateful shader in `test/gpu-stand-in.test.ts` does. The stand-in calls the initializer for each audible subject and discards the results when it refuses the voice. A subsequent CPU probe calls the initializer again for the same subject. An initializer that registers or allocates a resource has already done that work once without a retained owner. Refusal should happen before the initializer runs, as it does for GPU weight reads.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: refusal after executing the initializer
- confidence: sure

## Hosted shader callbacks always see zero frame delta
- where: src/gpu/hosted.ts:100 (Hosted.values)
- scenario: A shader uses a subject field carrying the host's reduced-motion flag in WGSL and its JS equivalent reads `Number(setting.dt === Infinity)`. The documented CPU setting supplies Infinity under reduced motion, but while a compiled kernel stands in for this shader the host runner uploads 0 for every reached subject. Ordinary elapsed frame gaps and `maxDt` likewise never reach the hosted callback.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: hosted callbacks lack subject step tracking
- confidence: sure

## Closing after a failed shared-motion fold can leave its watch attached
- where: src/gpu/mirrors.ts:87 (Mirrors.of), src/gpu/mirrors.ts:130 (Mirrors.clear)
- scenario: Cue the same tween patch twice with a per-subject `ms` callback that succeeds initially. After a fold, schedule a timed change and let the callback throw when the change becomes due in the first voice's prepare. The second voice's mirror construction has evicted the first from `by`, but the first mirror takes back the watch in `Mirror.prepare` before advancing the change. The throw prevents the second mirror from taking it again. Closing the GPU side visits only `by`, leaving the patch's listener and its registered subjects retained by the first mirror.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: evicted mirrors can reacquire the watch
- confidence: sure

## A failed incremental mirror upload loses the rows needed on retry
- where: src/gpu/mirrors.ts:117 (Mirrors.upload)
- scenario: After a successful motion fold, retarget a subject on a mix without history and let the device queue throw once on the incremental mirror write. The due change has already committed and `take()` has drained the dirty rows. The next channel read retries with the same buffer and unchanged layout, so it uploads no rows for the now-settled change and dispatches with the old run. A failed write should leave the rows pending or force a full mirror upload on retry.
- evidence: read
- severity: low
- fix: src/gpu/submit.ts
- size: line
- cause: dirty ranges drained before upload succeeds
- confidence: sure

## A staggered motion can commit a future retarget while its arc holds the first frame
- where: src/gpu/prepare.ts:98 (prepare)
- scenario: Give an arc a 200 ms enter, a 200 ms blend, and an active tween with a named subject stagger of −100 ms. At arc time 150 ms the active voice is audible through the blend but still pending, so the CPU and shader clocks show the first frame at elapsed 0. The mirror instead advances that subject to elapsed 100 and commits a queued retarget timed for elapsed 80. On a mix without history this can also replace the stretch used to show the first frame. The retarget should stay pending until the subject's shown time reaches it.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: function
- cause: staggered mirror advances by raw time during a first-frame hold
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts

<!-- done: 5 findings, files read: 4 -->
