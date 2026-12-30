## A shared peak graph expands exponentially when a subject is read
- where: src/engine/mix/signals/signals.ts:226 (peak)
- scenario: Build the 30 paired layers of shared peak combinators in test/engine/mix/inert-signals.test.ts, then probe one subject. Each node recursively evaluates both children every time it is reached. The outermost signal makes over a billion leaf reads for a graph with about 60 nodes, stalling that frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts
- size: design
- cause: dependency sharing is used for graph checks but lost during evaluation
- confidence: sure

## A solo share supplies a different clock to the selector than a blend does
- where: src/engine/mix/signals/signals.ts:253 (share)
- scenario: Use a selector that reads 1 when setting.elapsed reaches 150 ms and 0 before that. Start both a two-member blend and a solo voice weighted by share(by, 1, 2) at mix time zero with voice rate 2. At mix time 100 ms the solo weight samples its voice elapsed time of 200 ms. The blend selector receives a SelectorSetting with elapsed equal to the mix timestamp of 100 ms. The solo therefore gives full weight while the equivalent member gives zero.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts
- size: function
- cause: share forwards the member setting without adapting it to selector semantics
- confidence: sure

## landsIn builds the same unread subject's stretch twice
- where: src/engine/mix/signals/rests.ts:308 (landsIn)
- scenario: Meet a subject inside its stagger, advance beyond the stagger without probing it again, then read the handle's landsIn while its tween would still be moving. The initial landed call builds the fresh stretch and calls the duration function. The estimate then builds the same stretch and calls the duration function again. This violates the handle's documented one read per stretch and can return a duration based on a different callback answer from the one used for the landing check.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts, src/values/motion/landing.ts
- size: function
- cause: landing preflight discards the fresh stretch needed by the estimate
- confidence: sure

## A long-lived input can keep a discarded crowd's sleeper records indefinitely
- where: src/engine/mix/signals/sleepers.ts:22 (awaitInputs)
- scenario: Many independent mixes sleep on one long-lived level. If a sweep runs while they are still live, swept records that large count. Drop host references to those mixes and continue replacing a small number of sleeping mixes on the same level. The set may never reach twice the historical live count plus 64 again, so the dead WeakRefs and their joined subscription arrays remain attached to the level even though the mixes themselves can be collected.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/sleepers.ts
- size: function
- cause: sweeping is triggered by net set growth above a historical threshold
- confidence: sure

## Files read
src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts

<!-- done: 4 findings, files read: 3 -->
