## Reading a shared peak graph repeats the same signal exponentially
- where: src/engine/mix/signals/signals.ts:230 (peak)
- scenario: Probe a subject in the “rests and wakes on a deep graph of pure signal combinators” setup in test/engine/mix/inert-signals.test.ts. Its 30 layers each reuse both peaks from the preceding layer. The dependency walk can check this graph quickly, but the voice's actual weight read makes over a billion leaf calls for one subject because each branch reevaluates the same subgraphs. A frame can stall even though the graph contains only about 60 signals.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared peak subgraphs are expanded as trees during evaluation
- confidence: sure

## A voice seek can let a mix sleep before a committed retarget plays again
- where: src/engine/mix/signals/rests.ts:174 (still)
- scenario: Use the history-backed setup from “seeked back past a retarget it kept history of” in test/values/motion/motion.test.ts, with a 100 ms tween and an explicit retarget at voice time 500. Sample past the retarget to commit it, then seek only the handle back to voice time 200 and sync a short step. The initial stretch has landed, so the permanent landing check accepts it even though the retained stretch at 500 will move the pose. A ticker can stop before reaching that stretch.
- evidence: read
- severity: medium
- fix: src/values/motion/landing.ts
- size: function
- cause: permanent landing checks the current stretch without checking for later committed stretches
- confidence: sure

## A paused tween keeps the ticker running at an unchanged pose
- where: src/engine/mix/signals/rests.ts:174 (still)
- scenario: Cue a 1-second tween with a numeric weight, sample it halfway through, and set the handle's rate to zero. Keep the mix clock running. Once the rate write has synced, the tween repeats the same pose indefinitely, but the stillness check requires it to land on the target it can no longer reach. A ticker sleeping on inert keeps requesting frames until another host call.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stillness checks for reverse motion and target landing without recognizing a stopped voice clock
- confidence: sure

## A long-lived input retains abandoned sleep subscriptions after its audience shrinks
- where: src/engine/mix/signals/sleepers.ts:34 (awaitInputs)
- scenario: Share a level across many mixes and let them go inert while all are still live. Once a sweep has recorded a large live audience, release those mixes and let them be collected. Even if only a few mixes now use the level, its waiting set and reverse subscription entries retain the old WeakRef records until the level changes or registrations exceed twice the historical sweep size plus 64. A level that remains unchanged can retain subscription records for the old audience indefinitely.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dead subscription sweep is driven by a historical high-water mark
- confidence: sure

## Files read

src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts

<!-- done: 4 findings, files read: 3 -->
