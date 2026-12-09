## Hosted shader sampling runs keep initializers before refusing the voice
- where: src/gpu/hosted.ts:106 (Hosted setting.keep)
- scenario: Cue a shader patch whose JS half lazily builds a per-subject lookup with `setting.keep`, as the existing stand-in test does with a constant initializer. Ask for the channel while the new kernel compiles, then probe the subjects on the CPU. The stand-in runs the initializer and discards its result, so the CPU runs it again. If the initializer acquires a resource or assigns a diagnostic ID, the discarded initialization is observable despite refusal.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts
- size: function
- cause: refusal evaluates the initializer before abandoning the sample
- confidence: sure

## An empty vector channel breaks compilation of unrelated GPU channels
- where: src/gpu/hosted.ts:42 (hostRunner)
- scenario: Build a kit with a scalar `y: sum()` and an optional lane `empty: vec(0, sum())`. The same zero-width vector constructor is exercised in `test/engine/fold/vec-members.test.ts`. Keep the empty lane on the CPU with a function patch that writes it. Even though the GPU only folds `y`, the host runner includes every channel in the code lookup and emits `array<f32, 0>()` for `empty`. WGSL rejects the zero-length array, so `y` cannot fold either.
- evidence: read
- severity: low
- fix: src/gpu/eligible.ts
- size: line
- cause: zero-width channels enter the host runner's channel lookup
- confidence: sure

## A one-axis angle vector cannot fold through the shader stand-in
- where: src/gpu/hosted.ts:187 (Hosted.values)
- scenario: Use `vec([angle()])` for a rotation channel and cue a new shader patch while its kernel compiles. Its JS half returns `{ rotation: [45] }` for that channel, and its WGSL half assigns `out.rotation = 45.0` as required by the kernel's one-axis output type. The GPU recognizes this kit channel through its vector-of-angles rule, but the stand-in's width-one decoder accepts only a number. It refuses the voice and loses the rotation channel until compilation completes.
- evidence: read
- severity: low
- fix: src/gpu/hosted.ts
- size: function
- cause: input width is used as a proxy for the JS value shape
- confidence: sure

## A fresh motion that reaches no registered subjects makes GPU dispatch retry until the stack overflows
- where: src/gpu/prepare.ts:108 (prepare)
- scenario: Register one visible batch and cue a fresh spring with a target predicate that selects a different batch. No registered subject reaches the spring, so its mirror never initializes a run and `motions.n` remains -1. The mirror has stride 0, whereas the scalar runner has stride 6. Preparation unpacks the patch and returns `unfit`. Dispatch immediately retries, rebuilding the same mismatched layout, until the stack overflows. The spring should contribute nothing for this batch and leave its channel available.
- evidence: read
- severity: high
- fix: src/gpu/prepare.ts, src/gpu/mirror.ts
- size: function
- cause: the retry assumes every constructed mirror discovered an axis count
- confidence: sure

## A staggered arc motion can commit a retarget while its first frame is held
- where: src/gpu/prepare.ts:98 (prepare)
- scenario: Use a named spring in an arc's active part with a 200 ms blend and a subject staggered by -100 ms. During the blend before that part starts, its weight is already positive, but its clock is held at 0. Queue `spring.to(subject, goal, 25)` before that frame. The table and CPU read the held frame at 0, while mirror preparation subtracts the negative delay from the unstarted clock and advances the subject at 100. It consumes the retarget early and can prune the original stretch without history.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts, src/gpu/mirror.ts
- size: function
- cause: mirror preparation omits the unstarted held-clock rule
- confidence: likely

## A hosted shader's JavaScript callback always receives a zero time gap
- where: src/gpu/hosted.ts:100 (Hosted.values)
- scenario: A host samples its mix every 16 ms and exposes the elapsed step in a shader's subject field. Its WGSL uses that field and its JS half uses the documented `setting.dt` to scale a displacement. After a previous sample at 16 ms, fold the newly cued shader through a stand-in at 32 ms. The hosted callback receives 0 and contributes zero displacement, while a CPU probe receives 16 and the matching native shader reads 16 from the subject field.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts, src/gpu/prepare.ts, src/gpu/side.ts
- size: design
- cause: hosted settings have no per-subject sample clock
- confidence: sure

## Closing after a failed shared-motion fold can leave a watch attached
- where: src/gpu/mirrors.ts:130 (Mirrors.clear)
- scenario: Cue the same tween patch in two GPU voices, as the shared-motion tests do with a spring. Queue a retarget whose per-subject tween-duration callback throws when the first voice commits it. The first mirror has already taken back the patch's watch in `Mirror.prepare`, but the second mirror is the only one still in `Mirrors.by`. The failed fold exits before the second mirror takes the watch back. Closing the GPU side detaches only the second mirror, so the patch keeps the first mirror and its subject data alive.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts, src/gpu/mirror.ts
- size: function
- cause: cleanup ignores placed mirrors evicted from the voice map
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts

<!-- done: 7 findings, files read: 4 -->
