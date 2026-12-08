## Owed lane contributions disappear after the signed 32-bit fill limit
- where: src/engine/lanes/subjects/owed.ts:32 (Owed.owes)
- scenario: Keep a mix filling past fill 2,147,483,647, then probe an existing subject that first meets a laned motion voice and owes its contribution. The fill stamp is stored as a negative Int32 while the current fill is still positive. The probe treats the voice as already included in the lane values and skips its contribution for that fill, when it should fold it on the general path.
- evidence: read
- severity: low
- fix:
- size: function
- cause: signed 32-bit fill stamp compared to an untruncated counter
- confidence: sure

## Files read

src/engine/lanes/subjects/bits.ts
src/engine/lanes/subjects/grow.ts
src/engine/lanes/subjects/lanesubjects.ts
src/engine/lanes/subjects/owed.ts

<!-- done: 1 findings, files read: 4 -->
