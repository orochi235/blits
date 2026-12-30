## Reading a shared graph of peak signals expands every path through the graph
- where: src/engine/mix/signals/signals.ts:230 (peak)
- scenario: Build the 30-layer diamond of peak signals over two levels used by the shared-dependencies test in test/engine/mix/inert-signals.test.ts, then probe the frozen voice for a subject. Each peak calls both children again even when an earlier branch evaluated the same child for the same subject and setting. The first pose read makes over a billion leaf calls for about 60 peak nodes and can stall the frame loop. The existing test deliberately skips the pose read.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shared peak subgraphs are evaluated as trees
- confidence: sure

## A standalone share can give its selector different input than the blend gives it
- where: src/engine/mix/signals/signals.ts:256 (share)
- scenario: Use a selector that returns 0.25 when setting.state is undefined and 0.75 when it is a number. Give both members patches with a numeric state initializer. In a two-member blend the selector receives a SelectorSetting with undefined state, so member 1 gets 0.25. Cue that same member alone with share(by, 1, 2) and the selector receives the member's numeric state, giving it 0.75 instead of the promised blend share.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: standalone shares forward a member setting to the blend selector
- confidence: sure

## Asking landsIn can solve the same moving subject's stretch twice
- where: src/engine/mix/signals/rests.ts:311 (landsIn)
- scenario: Probe one subject on a damped spring and ask handle.landsIn mid-flight, as in test/lands-in.test.ts. The initial landed check evaluates the subject's stretch and finds it moving. The estimate then evaluates the same stretch again in motionLandsIn. The public Handle.landsIn contract says it reads each subject's stretch once.
- evidence: read
- severity: low
- fix: src/values/motion/landing.ts
- size: function
- cause: separate landing check before the estimate pass
- confidence: sure

## Files read

src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts
<!-- done: 3 findings, files read: 3 -->
