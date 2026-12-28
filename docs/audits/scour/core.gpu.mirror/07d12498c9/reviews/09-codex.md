## A failed fold can leave a detached mirror watching a shared patch
- where: src/gpu/mirror.ts:185 (Mirror.prepare)
- scenario: Cue the same tween patch in two GPU voices and queue a retarget whose duration callback throws when the first voice releases it. Mirrors.of detaches the first mirror as it creates the second, but prepare.ts still runs both preparation closures in voice order. The first mirror takes the watch back and then throws before the second can reclaim it. Closing the GPU side now visits only the second mirror in Mirrors.clear, leaving the first mirror, its subject list and its row buffer retained by the patch's listener. Closing should release the watch even after a failed fold.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts
- size: design
- cause: detached mirrors can reacquire an untracked watch
- confidence: sure

## A length-settled spring can snap to its goal on the release frame
- where: src/gpu/run-row.ts:78 (putRun)
- scenario: Cue a two-axis spring with from [1.00000003, 0], to [0, 0], zero initial velocity, settle 1 and settleBy 'length'. At release the CPU keeps the initial position because the distance exceeds 1. The negative law threshold bypasses clearOf, so the GPU gets a displacement of exactly [1, 0], computes a length of 1 and outputs the goal [0, 0] immediately.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: design
- cause: the length settle test loses the f64 boundary decision
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 2 findings, files read: 5 -->
