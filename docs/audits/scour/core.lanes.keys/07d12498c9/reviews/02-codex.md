## A thrown callback leaves a partially folded frame eligible for reuse
- where: src/engine/lanes/keys/fill.ts:61 (fillAll)
- scenario: Two busy lanes write to the same channel and the second lane's patch or keys easing throws once. After the caller catches it, a probe at the same mix time and version can read the partial fill. With no changed motion, input, or ball stamps, the cache check accepts the timestamp and version written before the callback, even though the remaining lanes were never folded. The next probe should rebuild the frame.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: fill stamp published before successful completion
- confidence: sure

## An early peak in a fade curve makes other subjects jump to full weight
- where: src/engine/lanes/keys/fill.ts:249 (reset)
- scenario: Two subjects on one busy lane are staggered. Use a fade-in curve with points (0, 0), (0.25, 1), (0.5, 0.5), and (1, 1), written as (phase, output). When the later subject is a quarter of the way through its fade and the earlier subject is halfway through, reset sees weight 1 for the later subject and skips the earlier subject's envelope. The earlier subject receives weight 1 where the curve gives 0.5.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts, src/engine/time/clock.ts
- size: function
- cause: treats an easing output of one as a completed fade
- confidence: sure

## Silent numeric keys run easing callbacks on busy lanes
- where: src/engine/lanes/keys/keyfill.ts:64 (runKeys)
- scenario: A busy keys lane outside a role has numeric weight 0 and is partway between two stops. Its custom easing still runs and can throw or produce observable side effects. The same voice on the general path skips the interpolation entirely while silent. A fully faded-out subject or an individual ramp that reaches zero can also hit this branch.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/keyfill.ts, src/engine/lanes/keys/fill.ts
- size: function
- cause: zero-weight test follows interpolation
- confidence: sure

## Crowd rows reuse custom easing results across fills
- where: src/engine/lanes/keys/keyrows.ts:139 (KeyRows.fold)
- scenario: A busy crowd contains a named keys voice paused between stops. Its custom easing reads a host-controlled curve parameter from a closure. Change the parameter and advance mix time while leaving the voice paused. The next fill reuses the previous eased fraction if the row's timing and phase still match the pool's last search, so the pose stays stale. The general path calls the easing again at the new mix time.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/keyrows.ts
- size: function
- cause: caches custom easing output using only timing and phase
- confidence: sure

## Packed keys rows ignore a numeric channel's configured interpolation
- where: src/engine/lanes/keys/keyrows.ts:84 (KeyRows.add), src/engine/lanes/keys/keyrows.ts:165 (KeyRows.fold)
- scenario: Configure a stock sum channel's writable lerp before constructing the mix so it interpolates with u squared. Cue keys from 0 to 100 for one named subject, and probe at phase 0.5 when its crowd is busy. The channel still qualifies by its stock fold arithmetic, so the packed row gives 50 using a straight lerp. The general keys reader uses the mix's configured lerp and gives 25.
- evidence: read
- severity: low
- fix: src/engine/lanes/crowd/rows.ts, src/engine/lanes/keys/keyrows.ts, src/engine/lanes/keys/fill.ts
- size: function
- cause: straight fold eligibility used as proof of straight interpolation
- confidence: sure

## Files read
src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 5 findings, files read: 4 -->
