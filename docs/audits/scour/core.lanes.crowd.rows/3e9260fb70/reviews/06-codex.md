## A motion weight signal runs twice when the fill defers its sample
- where: src/engine/lanes/crowd/sample.ts:284 (move)
- scenario: Cue a tween over two subjects with a weight signal and a per-subject `ms` callback. Read both subjects on consecutive frames, then retarget the first subject and probe it on the next frame. `runMotion` calls its weight signal before discovering the due retarget. `move` defers the sample, so the probe calls the same signal again on the general path or while paying the owed voice. The general-only path weighs the subject once. A signal that probes its mix also performs that read twice.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts, src/engine/lanes/crowd/crowd.ts, src/engine/lanes/crowd/sample.ts
- size: function
- cause: weight is evaluated before the fill tests whether it can sample
- confidence: sure

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 1 findings, files read: 2 -->
