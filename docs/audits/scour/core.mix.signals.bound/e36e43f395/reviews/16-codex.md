## A role probe inside a finder calls the same finder again before it answers
- where: src/engine/mix/signals/bound.ts:137 (copyBound)
- scenario: Cue a longer-running voice in a named role with a finder. Inside that finder, use `m.probe(subject, undefined, { role })` to read the role while assembling its membership. The live bound is marked as finding, but the role probe builds a current-time projection whose copy starts with `finding = false` and no cached result. The copy invokes the same host finder again while the first call is active. A finder that consumes a list prepared for the frame can lose that answer to the nested call. The nested read should see the in-progress finder's empty membership, as a normal nested probe does.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a current-time bound copy drops the in-progress finder guard
- confidence: sure

## A zero-weight lane row can carry an active replacement band out of its bound
- where: src/engine/mix/signals/bound.ts:343 (runBounded), src/engine/mix/signals/bound.ts:380 (leave)
- scenario: Warm a bounded keys lane on a rest-less replacement channel with band thresholds on 0.8 and off 0.2, and probe B at weight 1. On the next frame keep B within the ball, set its signal to 0, and probe only another subject in the busy lane. The provisional fill writes 0 to B's row and defers clearing its band until B is probed. On the following frame move the ball off B and probe B. The outside-bound path sees the stored row weight of 0 and skips the band check, so B can take the lane path with its band still on. When B reenters at weight 0.5, it replaces through the stale on band. The outside probe should have cleared the band so reentry requires the 0.8 threshold. The same weight guard is used for role lanes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: provisional row weights are used as evidence that replacement bands were cleared
- confidence: sure

## A probe inside a finder can commit a step at a provisional weight of zero
- where: src/engine/mix/signals/bound.ts:261 (inBound)
- scenario: Use a stepping patch whose step adds `setting.weight` to its state, as in test/engine/time/owner.test.ts. Admit placed subjects A and B through a finder and probe both at the initial frame. On a later frame, start by probing A and have the finder probe B before returning both indices. The nested probe treats B as outside while the finder runs, so it commits B's step at weight 0. When the host probes B after the finder returns, B weighs 1 but its step for the frame has already been used. The in-progress probe should leave the step available for the read with resolved membership.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: unresolved membership is treated as an ordinary out-of-bound read
- confidence: sure

## Files read
src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 3 findings, files read: 2 -->
