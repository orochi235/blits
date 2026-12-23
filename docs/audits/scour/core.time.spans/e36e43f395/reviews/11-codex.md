## Unbounded speed can trigger a spill even when the children can fit
- where: src/engine/time/fit.ts:205 (rescale)
- scenario: Fit two simultaneous children in a 100 ms span. One required child takes 100 ms at a fixed rate. The other takes 200 ms and has faster: Infinity. A factor of 2 fits both, but the shortest layout equals the budget because of the fixed child. The unbounded search caps the factor at the first layout within 1 ms of that shortest length, leaving the second child at about 101 ms and causing it to spill.
- evidence: read
- severity: medium
- size: function
- cause: the fallback speed cap runs when the shortest layout equals the budget
- confidence: sure

## Conclude can delay a jump past the child's own earliest time
- where: src/engine/time/fit.ts:264 (conclude)
- scenario: Set fit: conclude() on a queued span and cue two skippable patches in one frame with earliest: 200 and earliest: 100, in that order. Both lengths become zero, but layout still uses the first child's start as the second child's predecessor bound. The second jumps at 200 ms even though conclude promises to jump it as early as its own floor allows at 100 ms.
- evidence: read
- severity: low
- size: design
- cause: conclude retains predecessor constraints on skipped children
- confidence: sure

## A queued child reversed by its handle is priced at zero duration
- where: src/engine/time/span-plan.ts:69 (leftOf)
- scenario: In an unbudgeted queue, put a 100 ms patch after a 300 ms patch. While the second child waits, set its handle's rate to -1, then cue a third patch. The handle places the waiting child's initial elapsed at 100 ms so it can run back to zero. leftOf uses the forward endpoint because that child is pending, and remaining returns zero before considering its reverse clock. The third patch is placed at 300 ms alongside the reversed child instead of at 400 ms.
- evidence: read
- severity: medium
- size: function
- cause: the remaining-time shortcut uses the forward endpoint for pending reverse clocks
- confidence: sure

## A custom fit can pass the budget check with a rate the engine discards
- where: src/engine/time/fit.ts:339 (settle)
- scenario: Use a custom fit that returns a factor of 2 for each claim. In a 500 ms span, cue a required 700 ms child with faster: 2. After 100 ms it has played 200 ms. Pin its handle at rate 1 and cue a weak 50 ms sibling. The custom fit still returns 2 for the pinned child, so settle sees 275 ms of work against 400 ms left. Applying the plan restores factor 1 on the pinned child, leaving 525 ms of work, yet the fit reports fell: false and the sibling escapes instant spill.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts, src/engine/time/spans.ts
- size: design
- cause: budget validation precedes enforcement of handle-owned rates
- confidence: sure

## Files read
src/engine/time/fit.ts
src/engine/time/span-plan.ts
src/engine/time/spans.ts

<!-- done: 4 findings, files read: 3 -->
