## History compaction misses an owner’s ramp turn when its parent runs backward
- where: src/engine/time/map.ts:692 (turnsOf)
- scenario: At outer local time 600 ms, ramp an inner owner from +1 to -1 over 200 local ms. Its clock peaks at outer local time 700. Advance the outer owner to 1000 and reverse it so it crosses 700 again. If a descendant’s clock writes bracket the return crossing, its stint compaction gets only the earlier forward crossing as a break. It treats the return interval as a sweep between the readings at its endpoints and can lose the excursion to the peak.
- evidence: read
- severity: medium
- fix: src/engine/time/trim.ts
- size: function
- cause: one forward crossing per ramp
- confidence: sure

## Reverse crossing queries can date a child after its owner has closed
- where: src/engine/time/map.ts:135 (search)
- scenario: Nest an owner starting at outer local time 100 ms with a linear remap window [100, 200] of length 100. Give its child an explicit start of 0 and let the outer owner run forward to 150 and then backward to 25. For a lastRunBack query about child elapsed 50 spanning the reversal and closure, the real downward passage is the closure at outer local 100, when the child reading falls from 100 to hidden. The search also extrapolates the inner owner below its start and finds a fictitious later hit at outer local 50. The child has no reading there.
- evidence: read
- severity: medium
- size: line
- cause: start visibility enforced only for first crossings
- confidence: sure

## Files read

src/engine/time/map.ts
src/engine/time/origin.ts
src/engine/time/started.ts

<!-- done: 2 findings, files read: 3 -->
