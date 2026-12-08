## Dropping a subject leaves its lane debt attached to a reusable number
- where: src/engine/lanes/subjects/lanesubjects.ts:58 (forget)
- scenario: A moving laned spring leaves subject A owing a voice this fill. Drop A and number B without advancing mix time or otherwise forcing a lane refill. The allocator hands A's number to B, and `owes(B's slot)` still returns true. Even before reuse, the dropped subject's debt can block `pull` from renumbering a surviving subject into the hole for the rest of the fill.
- evidence: read
- severity: low
- fix: src/engine/lanes/subjects/owed.ts
- size: function
- cause: release never clears the slot's fill debt
- confidence: sure

## Lane debts stop being recognized after 2³¹ fills
- where: src/engine/lanes/subjects/owed.ts:44 (owe)
- scenario: A continuously running mix reaches fill 2,147,483,648, about 414 days at 60 fills per second. When a moving laned spring defers a subject to the general fold, `owe` stores −2,147,483,648 and `owes` compares it with the positive fill counter. The fold skips the deferred spring, leaving its contribution out of the pose.
- evidence: read
- severity: low
- fix:
- size: line
- cause: signed 32-bit storage for an untruncated fill counter
- confidence: sure

## Files read

src/engine/lanes/subjects/bits.ts
src/engine/lanes/subjects/grow.ts
src/engine/lanes/subjects/lanesubjects.ts
src/engine/lanes/subjects/owed.ts

<!-- done: 2 findings, files read: 4 -->
