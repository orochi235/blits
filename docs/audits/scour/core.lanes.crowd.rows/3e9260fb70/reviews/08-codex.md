## Refilling a tween can replace the sample a probe already read
- where: src/engine/lanes/crowd/sample.ts:158 (runMotion)
- scenario: Cue one 400 ms tween from 0 to 100 on a sum channel for two subjects staggered by 0 and 20 ms. Give it a custom easing that selects linear or quadratic from an external control. Keep the lane busy by probing both subjects every frame. At 100 ms, probe both with linear easing, leaving the easing memo at the second subject's progress. Switch to quadratic and set the voice weight to 0.5 without advancing mix time. When the first subject is probed again, move calls settle, which reconstructs its bare sample using the new easing and folds 3.125. The previous probe read 25, so the contribution at the new weight should be 12.5. Crowd row copies also reconstruct bare samples through fixRows.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/bare.ts, src/engine/lanes/crowd/crowd.ts
- size: design
- cause: custom easing output discarded and reconstructed after its inputs change
- confidence: sure

## Filling a pull commits a later subject's retarget before earlier callbacks can read the old stretch
- where: src/engine/lanes/crowd/sample.ts:291 (move)
- scenario: Keep a busy numeric tween lane on subjects A and B with no history. Add a stateful patch on a different channel that reads the tween for B at explicit voice time 25 ms when it is called for A. Warm up consecutive pulls over A and B, then queue a timed retarget for B at 50 ms and pull both at 75 ms. The fill commits B's retarget before invoking A's general-path patch. With an infinite horizon, the commit overwrites B's previous stretch, so A reads the new stretch's starting value at 50 ms instead of B's position at 25 ms. With lanes off, A's callback runs while B's retarget is still queued and reads the old stretch.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: a guaranteed later read is treated as permission to publish its motion changes early
- confidence: sure

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 2 findings, files read: 2 -->
