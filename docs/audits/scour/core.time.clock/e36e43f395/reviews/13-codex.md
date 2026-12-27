## A turning ramp can miss its own forward peak
- where: src/engine/time/clock.ts:402 (crossingWith)
- scenario: Start at clock time 0 and ramp from rate 1 to -2 over 100 ms. The clock reads 16.666666666666668 at the turn computed by crossingWith. A forward crossing query for that reading, such as a child start pinned to the parent's reading at that instant, returns Infinity because timeWith computes the peak as 16.666666666666664. The query should return the turn at approximately 33.333 ms.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the inverse and forward clock evaluate the turn with different arithmetic
- confidence: sure

## The motion history range can put its lower bound past an arc child's held position
- where: src/engine/time/history-range.ts:22 (elapsedRange)
- scenario: Keep a rate-1 motion child held at an arc stop of 100 while its owner's clock advances through 150 to 200. Over that window the child reads the position at owner time 100 throughout. elapsedRange evaluates the child at owner times 150 and 200, so its lower bound is already 50 ms past the held position. The pruning horizon should still protect the held position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owner time bypasses the child's stopsAt cap
- confidence: sure

## Restoring an old clock archive loses the elapsed threshold of a compacted keep-state seek
- where: src/engine/time/old-clocks.ts:115 (stintsLeft)
- scenario: In an old store, a keep-state seek lands at elapsed 40 after a clock had reached 100, then enough rate writes compact the old clocks. The old writer can keep that clock with cut: 40. Its origin lookup could still use that clock for a stateful subject starting at 30, but skipped it for one starting at 60. Conversion marks the next retained stint as sought at its own start and loses the cutoff of 40, so replay can reuse the pre-seek origin for the subject at 60 or restart a subject whose start survived the seek.
- evidence: read
- severity: low
- fix: src/engine/time/stints.ts, src/engine/time/map.ts
- size: design
- cause: an elapsed cutoff is converted to an unconditional seek flag on a different clock
- confidence: likely

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts

<!-- done: 3 findings, files read: 3 -->
