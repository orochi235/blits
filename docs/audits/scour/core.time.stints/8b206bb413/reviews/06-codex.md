## Instant spill delays a child the custom fit already skipped immediately
- where: src/engine/time/fit.ts:369 (settle)
- scenario: In a strong 100 ms span, use a custom fit that skips a weak child with earliest: 50 and jump: 'now'. Leave a required 200 ms child playing at its own rate. The required child triggers spill, which replaces the weak child's immediate jump with a jump at 50 ms. The plan already skipped that child and should keep its immediate jump.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: spill rewrites the jump mode of children the fit already skipped
- confidence: sure

## A finite fit can be rejected when the shortest layout exactly matches the budget
- where: src/engine/time/fit.ts:215 (rescale)
- scenario: In a together span with a 100 ms budget, cue a fixed 100 ms child and a 1,000 ms weak child with faster: Infinity and earliest: 99.9995. The weak child can fit at a finite factor of 2,000,000. The probe at 1,000,000 still runs past the budget, so the fallback takes a factor of about 1,000 and the default spill jumps the weak child to its end.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a single finite rate probe is used to decide if the minimum is attainable
- confidence: sure

## A parent seek during sleep can undo a child's rate write before it wakes
- where: src/engine/time/span-clock.ts:22 (unfit)
- scenario: Let a live owner pause at local time 100 and let its mix sleep. Set its live child's rate from 1 to 2, then seek the paused owner back to 50 with state: 'keep' in the same sleep. The seek restores the child to its earlier stint because 50 is below 100. At wake the child's active anchor is no longer its sleep anchor, so wakeVoice does not move the rate write to the wake. The child remains at rate 1 until the owner reaches 100 again, though the write made in the sleep should count from the wake.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts, src/engine/time/stints.ts
- size: design
- cause: stint restoration treats a sleeping write's provisional local boundary as final
- confidence: likely

## A new stint can sort before a restored owner write at the same mix time
- where: src/engine/time/stints.ts:70 (nextOrder)
- scenario: Restore a stored frame in a fresh session where an owner has just sought at mix time 100 and its child has few or no stints. Seek the child at that same mix time. The stored owner's order can be higher than the process counter and the child's last order. The child receives a lower order, so a historical read at the child's seek order takes the owner's pre-seek clock. The child's seek was made after the owner's and should be read on the owner's post-seek clock.
- evidence: read
- severity: low
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: the global write counter only observes the list receiving a write
- confidence: likely

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 4 findings, files read: 5 -->
