## Hosted shader patches always receive zero for the sample interval
- where: src/gpu/hosted.ts:182 (Hosted.values)
- scenario: On a mix with reduced motion enabled, compile a kernel and then cue a new unstaggered shader patch whose WGSL writes 1 and whose JS `at` writes 1 when `setting.dt === Infinity` and 0 otherwise. Both halves give 1 on their normal paths in that mix. While the new kernel compiles, Hosted calls the JS half with its constant dt of 0, so the stand-in writes 0. The reduced-motion setting requires Infinity even on the first read.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts, src/gpu/prepare.ts
- size: design
- cause: hosted sampling never supplies the patch's sample interval
- confidence: sure

## Rejected fitted-span cues permanently retain their staging buffers
- where: src/gpu/timings.ts:296 (Timings.stage)
- scenario: On a GPU mix, repeatedly attempt to cue a patch with `loop: true` into a fitted span, with 32,768 named subjects and a stagger alternating between 0 and 10 ms. The cue invokes staging before the fitted span rejects the endless child. Each attempt allocates a separate codes buffer and stores a strong reference to the rejected voice, which never joins the mix or reaches done. Neither the next stage nor a successful fold removes those entries, so a long-lived mix can accumulate them until it closes.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/gpu/timings.ts
- size: function
- cause: staging takes ownership before cue validation is complete
- confidence: sure

## Empty registrations can leave retired code buffers alive
- where: src/gpu/timings.ts:271 (Timings.clear)
- scenario: Fold a scene with many named staggered voices of 32,768 subjects and two distinct delays, then unregister the subjects with `subjects([])` and let those voices finish. The registration clears the blocks but retains their codes buffers. Dispatch returns before timing placement for an empty registration, so ordinary syncs and reads never prune the buffers. With no subsequent staggered cue, the removed scene's buffers and their voice references remain until the entire GPU side closes.
- evidence: read
- severity: medium
- fix: src/gpu/timings.ts, src/gpu/side.ts
- size: function
- cause: buffer pruning depends on another stage or completed placement
- confidence: sure

## Preparing a rejected fold commits motion changes
- where: src/gpu/prepare.ts:88 (prepare)
- scenario: Queue an untimed retarget on an already sampled motion subject, then request a GPU channel in a frame whose compiled fold exceeds MAX_ROLES. Preparation advances the motion and stamps the pending change before dispatch checks the role count and returns no channel. If the host first probes the subject on a later frame, the retarget has already started at the rejected fold's time. A fold that fails the role limit should leave the next live sample to stamp the change.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts, src/gpu/side.ts
- size: function
- cause: irreversible motion preparation precedes dispatch validation
- confidence: sure

## Delay compression retains a full 32 KiB array for every small stagger
- where: src/gpu/levels.ts:63 (distinct)
- scenario: Cue 10,000 live voices naming two subjects each with different delays, and fold on the GPU. Each cached pair of delay levels retains the full 4,096-double scratch array because the result is a subarray view. The delay values alone retain about 313 MiB for 20,000 doubles, even when only two values per voice are needed.
- evidence: read
- severity: low
- fix: src/gpu/levels.ts
- size: line
- cause: cached subarray retains full scratch backing store
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/levels.ts
src/gpu/mirrors.ts
src/gpu/origins.ts
src/gpu/prepare.ts
src/gpu/timings.ts

<!-- done: 5 findings, files read: 7 -->
