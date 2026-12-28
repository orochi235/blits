## A failed shared-patch fold can leave an evicted mirror listening after GPU teardown
- where: src/gpu/mirror.ts:185 (Mirror.prepare)
- scenario: Cue two GPU voices on the same mix with one tween patch and an eligible easing. A timed retarget becomes due during preparation of the first voice and its duration callback throws. The first mirror was detached and removed from the registry when the second was constructed, but prepare gives it the patch's watch again before advancing the retarget. If the caller closes the GPU side after the error, teardown detaches the second mirror, which does not own the watch. The patch retains the first mirror and its row buffers and keeps delivering change notifications.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts
- size: design
- cause: watch reacquisition by an untracked mirror
- confidence: sure

## Length-based settling can snap a GPU glide to its goal on its first frame
- where: src/gpu/run-row.ts:78 (putRun)
- scenario: Cue a glide from 0 with velocity `0.1 + 0.2`, `ms: 1000`, `settle: 0.3`, and `settleBy: 'length'`. The CPU's initial speed exceeds the threshold and its first frame is at 0. The row writer skips its rounding guard for a negative encoded settle, so the GPU rounds the speed and distance to its threshold, considers the glide settled, and shows the goal near 0.3. The existing GPU near-threshold glide case uses the same inputs with axis-based settling.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: threshold rounding guard covers only axis-based settling
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 2 findings, files read: 5 -->
