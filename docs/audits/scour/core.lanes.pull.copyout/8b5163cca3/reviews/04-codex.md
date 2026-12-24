## A failed nested pull can preserve a speculative motion update for an unread subject
- where: src/engine/lanes/pull/early.ts:102 (Early.undo)
- scenario: Warm a repeated pull over A and B in a mix without history, with a laned spring on B and an off-lane patch on B folded before the spring. Queue a timed retarget for B. On the next pull the fill applies B's change early. While folding A, an off-lane callback pulls B and B's earlier patch throws before the nested fold reaches the spring. If the error escapes the outer pull too, B's retarget remains committed even though neither pull reached B's spring. A subsequent seek of the spring voice back across the change should see the same run as it would if the failed pulls had never landed it.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: nested cleanup clears the rollback mark for a slot assigned before the fold succeeds
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/early.ts
src/engine/lanes/pull/written.ts

<!-- done: 1 findings, files read: 3 -->
