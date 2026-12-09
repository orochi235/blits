## The host runner gives shader callbacks a zero frame delta
- where: src/gpu/hosted.ts:182 (Hosted.values)
- scenario: A shader patch's JS fallback reads the public `setting.dt`, for example to choose its first-frame or advancing-frame value. Probe an advancing subject that was sampled 16 ms earlier and the CPU supplies 16 ms. When the same callback runs through the host runner while its pipeline compiles, it receives 0 on every frame and produces the first-frame value.
- evidence: read
- severity: low
- fix: src/gpu/shader-patch.ts
- size: design
- cause: the full callback setting is promised without providing a subject clock
- confidence: sure

## Omitting a channel named constructor can refuse a hosted shader voice
- where: src/gpu/hosted.ts:185 (Hosted.values)
- scenario: Declare a numeric channel named `constructor` and a shader patch that writes it for only some subjects. For an omitted subject, delete the optional `constructor` property from the plain object typed as `Partial<Pose>` that `at` returns. The CPU folds no contribution from that channel. On the stand-in, the inherited `Object.prototype.constructor` reaches `numbersOf`, which refuses the voice and leaves its channel unavailable while the pipeline compiles.
- evidence: read
- severity: low
- size: line
- cause: inherited properties counted as contributions
- confidence: sure

## A rejected stand-in can still commit motion retargets
- where: src/gpu/prepare.ts:88 (prepare)
- scenario: Compile a spring kernel for a mix with one channel, then cue a fresh spring using the same runner and queue an untimed retarget for a subject the new voice has never sampled. Also cue a new shader on that channel whose JS callback calls `setting.keep`. Preparing the stand-in advances the new spring and stamps the retarget before `Hosted.place` refuses the shader. The retry has no stand-in that can fold the channel. The unprobed subject's retarget has already started even though neither the GPU nor the CPU folded it.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/side.ts
- size: design
- cause: motion commits precede candidate acceptance
- confidence: sure

## A hosted shader runs state initializers even when it refuses the voice
- where: src/gpu/hosted.ts:106 (Hosted.setting.keep)
- scenario: A shader callback uses the documented `setting.keep` to create per-subject state on the CPU. While the shader compiles, the stand-in runs the initializer and discards its result, then refuses the voice. When the host probes the unavailable channel, the initializer runs again for the same voice and subject. The initializer should run once for the record that keeps its result.
- evidence: read
- severity: low
- size: function
- cause: refusal is deferred until after executing the initializer
- confidence: sure

## Unregistering subjects leaves timing code buffers allocated
- where: src/gpu/timings.ts:271 (Timings.clear)
- scenario: Fold a named stagger over 40,000 subjects with repeated delays, then let the voice end and call `gpuOf(m).subjects([], fieldsOf)` while keeping the mix alive. The timing blocks clear, but their dedicated GPU code buffers and the owning voices remain in `sent`. Empty registrations exit before timing placement, so even subsequent channel reads leave those buffers allocated until another named stagger is cued, a nonempty layout is prepared, or the side closes.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: registration reset drops blocks without releasing cached GPU buffers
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
