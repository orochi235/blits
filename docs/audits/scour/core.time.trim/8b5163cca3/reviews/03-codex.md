## A simultaneous owner seek and child rate write hides the child's backward landing from trimming
- where: src/engine/time/trim.ts:113 (legsOf)
- scenario: Seek a running owner backward and change its running child's rate in the same mix frame. The owner seek ends up at the boundary between two child stint intervals. The earlier interval ends on the pre-seek reading and the later interval starts on the post-seek reading, but the owner seek is skipped at that boundary and the rate stint has sought=false. After enough later writes to trim, dating can still use the pre-seek high-water mark and discard the clocks that date a stateful subject crossed again after the seek.
- evidence: read
- severity: medium
- size: function
- cause: owner seeks mark landings only at cuts strictly inside a child stint
- confidence: likely

## A mark reached after reversing forward can lose its original crossing time
- where: src/engine/time/trim.ts:485 (zonesIn)
- scenario: Cue a long looping voice backward, run it back several passes, then turn it forward and vary its rate each frame. A mark at 250 ms in a 1,000 ms pass can first be reached going forward at elapsed 6,250 ms after turning at elapsed 6,000 ms, even if the opening elapsed was 10,000 ms. The mark reader selects the pass from the initial backward run's low point and looks for a forward crossing. Trimming only reserves marks near the opening elapsed, and dating's high-water marks already include the earlier backward readings. Once enough clocks accumulate to join, the forward crossing can move even though it dates a mark already in use.
- evidence: read
- severity: medium
- fix: src/engine/time/trim.ts, src/engine/marks/marks.ts
- size: design
- cause: trim uses opening pass and high-water dates for marks whose date comes from a later forward crossing
- confidence: likely

## Waking can move an awake clock write made at the same sampled time
- where: src/engine/time/stints.ts:331 (wokeStints)
- scenario: Write the rate of a resting voice while the mix is awake. Sync again within the same grid cell so the mix can report itself inert at the same sampled time. Write another rate during that sleep, then wake in a later cell. The two writes have the same since, and waking moves both entries, including the one that already took effect while awake. An origin query for an elapsed time the awake rate would have reached before the wake can then date it using the earlier clock instead.
- evidence: read
- severity: medium
- fix: src/engine/time/stints.ts, src/engine/time/transport/doze.ts, src/engine/mix/hosts.ts
- size: design
- cause: sleep membership inferred from a shared sampled timestamp
- confidence: likely

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 3 findings, files read: 3 -->
