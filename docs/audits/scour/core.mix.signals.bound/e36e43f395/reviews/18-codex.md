## A role probe inside a finder calls that finder again before it answers
- where: src/engine/mix/signals/bound.ts:152 (copyBound)
- scenario: Cue a finder-bounded voice in a role. Have its finder probe a placed subject in that same role to check the other members before writing its indices. The live finder has set `finding` and cleared `markedIn`. The role probe makes a current-time copy, whose fresh bound has neither flag set for the current frame. Reading its member invokes the finder a second time and can expose that member's contribution to the live finder while its own answer is still pending. The nested role probe should see that member outside the bound, as a nested plain probe does.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a current-time copy loses the in-progress finder guard
- confidence: sure

## A probe inside a finder can commit a step at a temporary zero weight
- where: src/engine/mix/signals/bound.ts:268 (inBound)
- scenario: With lanes off, place A and B and cue a looping stepping patch whose step integrates `setting.weight * dt`. Its finder probes B to inspect the scene, then returns both indices. After priming both subjects, advance the mix and probe A first. While the finder is running, B folds as outside and commits its step with weight 0. A subsequent probe of B in the same frame finds it inside with weight 1, but B has already stepped at that timestamp. Its state and output depend on which subject the host probes first. Temporary finder membership should leave the patch's step available for the resolved read.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: unresolved membership takes the same stateful path as confirmed exclusion
- confidence: sure

## Files read

src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 2 findings, files read: 2 -->
