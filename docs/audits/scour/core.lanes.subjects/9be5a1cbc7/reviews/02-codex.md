## Deferred lane contributions disappear after the fill counter exceeds the signed 32-bit range
- where: src/engine/lanes/subjects/owed.ts:8 (Owed.owes and Owed.owe)
- scenario: Keep a mix filling at 120 Hz for about 207 days, then probe a subject whose moving motion lane defers sampling through sample.ts. At fill 2147483648, owe records -2147483648 in the Int32Array while begin keeps 2147483648 in now. owes returns false, so the probe skips the laned voice on the general path even though the fill also skipped its contribution.
- evidence: read
- severity: low
- fix:
- size: line
- cause: signed 32-bit fill stamp compared with an untruncated counter
- confidence: sure

## Files read

src/engine/lanes/subjects/bits.ts
src/engine/lanes/subjects/grow.ts
src/engine/lanes/subjects/lanesubjects.ts
src/engine/lanes/subjects/owed.ts

<!-- done: 1 findings, files read: 4 -->
