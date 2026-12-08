## Repeated registered subjects leave earlier GPU rows stale after retargets
- where: src/gpu/numbering.ts:35 (Numbering constructor)
- scenario: Register [a, a] and fold once, then retarget a. Both output positions should show the same updated motion, but bySubject and rowOf record only the last row and Mirror.prepare only updates that row. The first row can also retain a reused subject number after release.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: design
- cause: one row stored per subject
- confidence: sure

## A failing initial run leaves the failed mirror subscribed
- where: src/gpu/mirror.ts:58 (Mirror constructor)
- scenario: A registered subject's from callback throws during freshRun, for example because the subject is missing required data. The watch was installed before numbering, so the constructor fails with motions.listener still retaining the failed mirror and the registration list. The owning Mirrors never received the mirror and cannot detach it on close. An existing watcher is also displaced before the replacement succeeds.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: watch installed before fallible initialization
- confidence: sure

## Dropping a GPU-only subject leaves its old initial stretch in the mirror
- where: src/gpu/numbering.ts:70 (unmetAt)
- scenario: GPU-fold a named subject with a dynamic from callback and no stagger, without ever probing or retargeting it. Change the callback's input, then drop the subject from the mix while leaving it in the GPU registration list. Motions.release deletes its cached first stretch but has no number to notify for, so the existing mirror keeps drawing the previous stretch. A fresh CPU probe starts from the new value.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/side.ts, src/gpu/met.ts
- size: design
- cause: unmet rows have no release notification
- confidence: sure

## Large stagger delays quantize the elapsed time of a freshly started tween
- where: src/gpu/run-row.ts:38 (putRun)
- scenario: Start the first GPU fold of a tween at voice time 16777217 ms with a subject delayed by 16777216 ms. Its first stretch starts at subject time 0, and the CPU reads 1 ms into it. The initial anchor equals 16777217, so its packed release time rounds from -16777217 to -16777216 and the shader subtracts a lag of 16777216 from the anchored time of zero. The two GPU terms cancel, showing the start instead of the 1 ms sample.
- evidence: read
- severity: low
- fix: src/gpu/mirror.ts, src/gpu/prepare.ts, src/gpu/runners/motion.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: one voice-wide origin makes the shader subtract separately rounded large values
- confidence: sure

## Closed GPU sides retain the last frame's value-region owners and backing array
- where: src/gpu/region.ts:25 (Regions)
- scenario: Fold a frame with voices and close the mix or lose the device while the mix remains reachable. GPU-side release clears mirrors and timing blocks, but Regions still holds the last frame's owners and packed values and keeps its peak-sized backing array. The retained mix's close closure still references the GPU side, so these allocations outlive teardown.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: value-region storage has no teardown path
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 5 findings, files read: 5 -->
