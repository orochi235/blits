## A fresh motion targeting no registered subjects can overflow the dispatch stack
- where: src/gpu/mirror.ts:81 (Mirror.number)
- scenario: Register subject A and cue a fresh scalar spring restricted to subject B, with no CPU probe of B. Numbering skips every GPU row, leaving the motion's axis count at -1. The mirror produces stride 0, while motionPack uses the scalar channel to produce stride 6. GPU prepare reports unfit, clears the packing cache, and Side.dispatch recursively retries with the same mismatch until it throws. The motion should leave A's GPU result at rest.
- evidence: read
- severity: high
- fix: src/gpu/mirrors.ts, src/gpu/prepare.ts
- size: design
- cause: stride taken from an uninitialized axis count
- confidence: sure

## A due retarget raised while another row advances misses the current fold
- where: src/gpu/mirror.ts:203 (Mirror.prepare)
- scenario: Use a tween whose per-subject ms callback retargets A when B's next stretch is released. Start with A's run unchanged, queue a retarget for B, and let the GPU fold at a time when both retargets are due. B's advance queues A's change after the work snapshot. The mirror writes A's old stretch and collects the new change as pending for a later fold. A CPU read of B followed by A commits A's change in that frame.
- evidence: read
- severity: medium
- size: function
- cause: changes raised during advancement only queued for rewriting
- confidence: sure

## A drop during another row's advance leaves the dropped row bound to a released slot
- where: src/gpu/mirror.ts:203 (Mirror.prepare)
- scenario: Register A and B for an unstaggered tween and give A a numbered, retargeted run. Have B's duration callback call mix.drop(A) when B next retargets. The drop reports A's slot after the recheck pass. The mirror consumes the report as a dirty-row notification, and Numbering.rowsFor returns A's cached rows without checking the slot. Even on the next fold those rows still carry A's released run instead of the fresh stretch for the still-registered subject.
- evidence: read
- severity: medium
- fix: src/gpu/numbering.ts
- size: function
- cause: late release notifications bypass slot revalidation
- confidence: sure

## A drop during registration can leave the mirror using a forgotten first stretch
- where: src/gpu/numbering.ts:39 (Numbering.constructor)
- scenario: Register A followed by B on a fresh spring whose from callback reads the subject's current value. A's initializer returns 0. While initializing B, update A's value to 10 and call mix.drop(A), as in the drop-and-refresh pattern covered by gpu-mirror.test.ts. The patch clears A's unnumbered first stretch, but construction has yet to install the mirror's watch. The second pass checks only subject numbers, so the mirror keeps rendering A from its cached first stretch at 0 instead of asking again.
- evidence: read
- severity: low
- fix: src/gpu/mirror.ts
- size: design
- cause: initialization caches first stretches before listening for invalidation
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 4 findings, files read: 5 -->
