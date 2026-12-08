## A failed mirror construction leaves its motion watch attached
- where: src/gpu/mirror.ts:58 (constructor)
- scenario: A motion patch's subject initializer throws while the GPU registers a previously unmet subject → the constructor has already installed its listener, but the caller receives no mirror to detach. The patch retains the failed mirror and its subject list, and subsequent motion changes still notify it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: listener acquired before fallible initialization
- confidence: sure

## Registering the same subject twice leaves one GPU row stale after a retarget
- where: src/gpu/numbering.ts:31 (Numbering constructor)
- scenario: Register `[a, a]` with `gpu.subjects`, render a spring, then retarget `a` → both rows initially describe the same subject, but only the last row is rewritten. The first output continues along the old stretch while the second follows the retarget. Registration preserves duplicates and documents output in registration order.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: design
- cause: one row stored per subject and per slot
- confidence: sure

## Dropping an unnumbered subject leaves its old first stretch in the mirror
- where: src/gpu/numbering.ts:70 (unmetAt)
- scenario: Render an all-subject motion with `from: subject => subject.x` on the GPU alone, so a registered subject still has no slot. Change its `x`, drop it from the mix, leave it in the GPU registration, and render again → motion release clears the patch's cached first stretch and returns without a slot notification. The mirror keeps the previous stretch instead of starting the subject afresh from its current `x` as a CPU read does.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/engine/voice/gone/lives.ts, src/gpu/met.ts
- size: design
- cause: mirror caches first stretches independently of release invalidation
- confidence: sure

## A failed row advance drops pending work for the other rows
- where: src/gpu/mirror.ts:173 (prepare)
- scenario: Retarget two registered subjects after a clean frame, then have the first subject's tween duration callback throw when its retarget is committed. The host catches the error and retries the fold → the second subject's still-pending retarget is lost from the mirror's work set because the dirty notifications were cleared before the first commit. With no further notification for the second subject, its GPU row keeps playing the old stretch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dirty notifications consumed before fallible work finishes
- confidence: sure

## A retarget during mirror setup can leave an already visited subject permanently unmet
- where: src/gpu/mirror.ts:78 (number)
- scenario: Register two previously unmet subjects A and B. While the initializer for B runs, it calls the patch's public retarget method for A. Numbering already recorded A as unmet, and the retarget synchronously creates A's slot and notifies the mirror. The unconditional clear at the end of numbering discards the notification, so the GPU keeps writing A's initial stretch and never commits the retarget unless A changes again.
- evidence: read
- severity: low
- fix: src/gpu/numbering.ts
- size: function
- cause: numbering clears notifications raised during initialization
- confidence: sure

## Rebasing a long stagger against the undelayed clock loses motion time
- where: src/gpu/run-row.ts:38 (putRun)
- scenario: Give a registered subject a delay of 2^27 ms and a 10 ms linear tween starting at its voice time 0. Jump the voice clock to 2^27 + 8 ms, forcing a full re-anchor. The packed release offset -2^27 - 8 rounds to -2^27 in f32. The runner also subtracts the 2^27 ms lag from the rebased clock of 0, making the tween's age zero although its CPU age is 8 ms.
- evidence: read
- severity: low
- fix: src/gpu/anchors.ts, src/gpu/mirror.ts, src/gpu/runners/motion.ts
- size: design
- cause: large delay and release offsets cancel after independent f32 rounding
- confidence: sure

## Files read
src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 6 findings, files read: 5 -->
