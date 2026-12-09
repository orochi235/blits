## A crowd motion ignores a due change queued by its own weight signal
- where: src/engine/lanes/crowd/crowd.ts:402 (rows)
- scenario: Warm up a one-subject linear tween from 10 to 40 over 100 ms with a weight signal returning 1. On the first probe at 30 ms, have the signal call `tween.set(subject, 90, 30)` once. The row reads its flags before calling the signal. The set marks the row stale and queues the change, but the row still uses its earlier flags and runs the copied stretch, contributing 19 instead of 90. The general path calls the weight signal before sampling the motion and sees the queued change.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: line
- cause: stretch flags read before a mutating callback
- confidence: sure

## A stretch changed during a fill loses the bare sample that fill published
- where: src/engine/lanes/crowd/bare.ts:142 (unbare)
- scenario: Probe a settled set of crowd rows regularly, with a linear tween from 10 to 40 over 100 ms ordered before a stateless patch. At 30 ms, let that later patch queue a one-time `tween.set(subject, 90, 30)`. The tween already folded 19 into the current fill. The stretch watcher calls `unbare` before the fill ends, so it reconstructs the previous frame's value and stamps the previous fill number. The first probe reads 19. Change another voice's weight and probe the same subject again at 30 ms. The refill cannot settle 19 onto the tween's record because its sample stamp differs from the probe's lane fill. It can read 90 on the general fallback, whereas an all-general first probe sampled and saved 19 before the later patch ran.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/bare.ts, src/engine/lanes/keys/fill.ts
- size: design
- cause: crowd sample timestamp updated only after all rows finish
- confidence: sure

## Reconstructing a bare sample can change the value an earlier probe read
- where: src/engine/lanes/crowd/bare.ts:143 (unbare)
- scenario: Use a tween with a custom ease `u => u ** exponent`, initially with exponent 1, and a second crowd tween with a different easing after it so the first ease is no longer memoized. Probe the first subject at halfway and get 50 from a 0-to-100 tween. Change exponent to 2 and change another voice's weight to force a refill at the same time. The first row was probed in this frame, so the refill materializes its old sample and settles it onto the subject record. Calling the easing again supplies 25 as the supposedly saved sample. The general path keeps the 50 it already sampled for that time and seek.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/bare.ts, src/engine/lanes/crowd/crowd.ts
- size: design
- cause: deferred reconstruction calls user easing again
- confidence: sure

## Dropping a crowd motion's subject from its weight signal throws
- where: src/engine/lanes/crowd/crowd.ts:392 (rows)
- scenario: After a one-subject tween has been probed across several frames, let its weight signal call `mix.drop(subject)` once and return 1. Dropping releases the slot and unplaces the row, clearing its record and resetting `Row.MET` to zero. The running row resumes after the signal and reads `.probed` from the now-undefined record. The fill should skip the removed row.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: line
- cause: row placement assumed to survive the weight callback
- confidence: sure

## A nested probe can be ignored by later rows in the same crowd fill
- where: src/engine/lanes/crowd/crowd.ts:403 (rows)
- scenario: In one crowd, put a named stateless patch for A before a named tween for B. Give B a short fade-in so it uses `rows`, and a custom ease `u => u ** exponent`. After warming the rows, make the first probe of the halfway frame call A's patch, which probes B and reads 50. A's patch then probes C, whose active tween uses a different ease, replacing the easing memo, and changes exponent from 1 to 2. The nested probe saved 50 on B's record. The outer loop captured `probed` before A's patch ran, so it skips checking the new probe mark and folds 25 for B. A later probe of B in that frame should use the settled 50.
- evidence: read
- severity: low
- fix: src/engine/lanes/crowd/crowd.ts, src/engine/lanes/crowd/bare.ts
- size: function
- cause: probe count snapshot spans user callbacks
- confidence: sure

## Files read
src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts

<!-- done: 5 findings, files read: 4 -->
