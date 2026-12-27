## An owner rewinding across a child's rate change can make history discard motion it still needs
- where: src/engine/time/history-range.ts:22 (elapsedRange)
- scenario: At owner time 100, change a running motion child's rate from 1 to 0.5. Then run the owner backward to local time 20, with a history window that starts after the child's rate write. Normal historical reads select the child's earlier clock below local time 100 and reach child time 20. The range uses only the 0.5 clock throughout that window and reports 60 as the lower bound, so motion history can prune stretches still needed between 20 and 60.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: control log split by write time only, without following owner-time stint boundaries
- confidence: sure

## Restored legacy rate changes are treated as seek barriers
- where: src/engine/time/old-clocks.ts:121 (stintsLeft)
- scenario: Page out an unowned voice on 2.0.0 after an ordinary rate change with no seek, then restore it. The migrated current stint records the rate change time as `soughtBy` even though `sought` is false. Mark-course lookup treats any finite `soughtBy` as a seek and uses zero instead of the normal course bound. The same sequence on a freshly cued voice retains negative infinity across the rate change. The intermediate and fallback stint constructors also assign a fresh seek boundary on ordinary changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: migration sets seek provenance from every stint boundary
- confidence: sure

## A turning ramp can miss a mark exactly at its reachable peak
- where: src/engine/time/clock.ts:351 (timeWith)
- scenario: Ramp a clock from rate 3 to -2 over 100 ms from elapsed 0. At the turn, 60 ms in, `elapsedWith` reads exactly 90. An upward mark or boundary at 90 goes through `crossingWith` to `timeWith`, which computes its top as 89.99999999999999 and returns infinity. The crossing should be at 60 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward integration and inverse use different arithmetic for the turning point
- confidence: sure

## Legacy clock migration loses the elapsed cutoff of a trimmed keep-state seek
- where: src/engine/time/old-clocks.ts:115 (stintsLeft)
- scenario: On 2.0.0, make enough rate changes for the voice to trim its past clocks, including a keep-state seek back to elapsed 100 after a retained clock had read 150. The old store can record `cut: 100` on that retained clock. Its rebuilt origin lookup ignored that clock for 150 and could still use it for 80. On restore the migration consumes only the presence of `cut` and puts a seek flag on the following stint. The retained clock can still supply the obsolete crossing at 150 because neither the cutoff nor a landing at 100 survives.
- evidence: read
- severity: low
- fix: src/engine/time/stints.ts, src/engine/time/map.ts
- size: design
- cause: an elapsed cutoff is reduced to a flag at the next retained boundary
- confidence: likely

## Files read
src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts

<!-- done: 4 findings, files read: 3 -->
