## Motion mirror tracking grows with every retired patch while the subject list stays fixed
- where: src/gpu/mirrors.ts:88 (Mirrors.of)
- scenario: Keep a fixed set of GPU subjects and cue successive fresh spring patches as old voices finish. Each patch adds a WeakRef to the tracking set. Removing its mirror and collecting the patch leaves the WeakRef in the set until the next subject relist, so a long-running mix with a fixed roster accumulates entries indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dead weak references are swept only when subjects are relisted
- confidence: sure

## Closing the GPU side after a failed shared-motion fold can leave the motion watched
- where: src/gpu/mirrors.ts:94 (Mirrors.of)
- scenario: Cue two ordinary non-replacing voices with the same spring patch. Constructing the second mirror evicts the first from the tracking map, but both remain staged for preparation. If the first mirror takes the watch back and then a spring parameter callback throws during its preparation, the second mirror never takes the watch again. Closing the GPU side detaches only the second mirror, leaving the patch's listener holding the first mirror, its rows and its subjects.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/prepare.ts
- size: design
- cause: a staged mirror can reacquire a watch after eviction
- confidence: sure

## Seeking back across a subject drop loses the hosted patch's pre-drop dt
- where: src/gpu/hosted.ts:251 (Hosted.drop)
- scenario: With tape history on and a compiled stand-in still hosting a shader, fold a registered subject at mix times 20 and 40 after cueing at 0. Drop it at 50, fold again at 60, then seek to 45. For a shader without a weight signal or CPU probe, its JS callback gets dt of 45 from the cue instead of 25 from the restored pre-drop step origin at 20. The hosted clock deletes its pre-drop state, while the per-subject GPU weight clock already restores the corresponding state on seek.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/reads.ts
- size: design
- cause: drops erase hosted clocks without a history snapshot
- confidence: sure

## An oversized stand-in can run a shader callback before the narrower kernel is tried
- where: src/gpu/prepare.ts:140 (prepare)
- scenario: Use the wide and narrow cached kernels from the role-limit test in test/gpu-stand-in.test.ts. Add a hostable shader on a wide-only channel whose JS callback throws for a registered subject, as a callback is allowed to do. The wide candidate would exceed MAX_ROLES and the narrow candidate could fold its channel independently. Preparation calls the wide candidate's JS callback before dispatch checks the table's role count, so the exception prevents the narrow fold. The same ordering applies to candidates whose voice table exceeds the binding limit.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: hosted callbacks run before table feasibility checks
- confidence: sure

## A CPU fallback loses the time of the last hosted patch sample
- where: src/gpu/hosted.ts:216 (Hosted.commit)
- scenario: Cue a shader with numeric weight and a JS callback that reads dt, as in test/gpu-stand-in.test.ts. With lanes disabled, let the stand-in host it at 20 and 40 ms without probing on the CPU. At 60 ms cue a CPU-only writer on that channel and probe. The CPU gets no sample clock from the GPU hook, which only looks in Reads and has no record for a numeric weight. The callback counts from the cue at 0 and sees 60 ms instead of 20 ms since it last ran.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/met.ts
- size: function
- cause: committed hosted patch clocks are private to the stand-in
- confidence: sure

## Files read
src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts
<!-- done: 5 findings, files read: 4 -->
