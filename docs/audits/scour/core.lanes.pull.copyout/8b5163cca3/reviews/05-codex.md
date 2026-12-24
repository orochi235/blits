## A throwing nested pull can prevent rollback of an unread motion
- where: src/engine/lanes/pull/early.ts:102 (Early.undo)
- scenario: Warm a pull over A and B with lanes enabled and no history. Queue a due motion retarget for B, with an off-lane patch on B ordered before the motion. On the next frame, the outer fill commits B's change early. A's off-lane callback calls a nested pull over B, whose earlier patch throws before B's motion is sampled. Let the error propagate. The nested pull clears B's read mark in its finally block after assigning B's slot, so outer rollback skips B and leaves the speculative retarget committed despite neither pull reaching the motion.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: assigning a nested pull slot is treated as consuming its speculative motion
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/early.ts
src/engine/lanes/pull/written.ts

<!-- done: 1 findings, files read: 3 -->
