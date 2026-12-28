## Conclude tells subsequent fit stages that an unskippable child was skipped
- where: src/engine/time/fit.ts:278 (conclude)
- scenario: Fit a 500 ms span containing a 700 ms nested span with `pipe(conclude(), fallback)`, where the custom fallback allows an overrun only if a child still has to play (`plan.skip.some((skip) => !skip)`). The nested span cannot be skipped, so the pipeline calls the fallback, but Conclude gave it `skip: [true]`. The fallback withholds its allowance and the outer span can report a failed fit. The next stage should see `skip: [false]`, which is also the decision the engine applies.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: skip flags ignore canSkip while jump flags honor it
- confidence: sure

## Restoring a store can put a new child seek before an older owner seek at the same mix time
- where: src/engine/time/stints.ts:70 (nextOrder)
- scenario: Page out an owner and its child after seeking the owner at mix time 200. Reopen the store in a fresh process, restore the voices at 200, and seek the child before advancing the mix clock. If the child had no prior clock write and the stored owner seek had order 20, the child's new seek gets order 1. A historical read immediately through the owner seek then includes the child seek, although the child write happened afterward. Such reads are used to decide which seek crossed a subject's origin or a mark.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: restored stint orders only advance the counter on a subsequent write to that same voice
- confidence: likely

## A together span lets one child's earliest start delay its siblings
- where: src/engine/time/fit.ts:152 (layout)
- scenario: At mix time 0, cue two 100 ms children into a 500 ms `together` span, with the first child's `earliest` at 400 and no floor on the second. The second starts at 400 because a zero share copies the preceding start. It can start at 0 under the documented together order. Reversing the cue order lets the otherwise identical second child start at 0.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: together order uses the same chained floor as stagger with a zero share
- confidence: sure

## A paused mix can retain every voice rate write after it has dropped their frames
- where: src/engine/time/stints.ts:294 (trim)
- scenario: Enable history, start a long-lived voice, advance to 100 ms, and pause the mix with its rate set to zero. Keep syncing and alternate the voice's rate between 1 and 2 once per host frame. The mix time stays at 100 ms, so the oldest control from before the pause remains within the history window. Its stint count caps trimming before the pause on every sweep. The stint list keeps growing after paused frames and their intermediate controls have been pruned. The pre-pause control and the remaining paused frames should stay restorable without retaining every superseded same-time rate write.
- evidence: read
- severity: medium
- fix: src/engine/time/trim.ts
- size: design
- cause: oldest retained stint count protects the entire suffix from compaction
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 4 findings, files read: 5 -->
