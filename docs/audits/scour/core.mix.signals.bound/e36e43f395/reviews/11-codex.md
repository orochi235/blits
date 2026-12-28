## A zero-radius around ball gives zero at its center
- where: src/engine/mix/signals/around.ts:143 (around)
- scenario: Plot a subject at (0, 0) and shrink an around ball centered there to radius 0 before the next sync. The signal returns 0 even at that exact point. The documented center weight is 1, and a zero-radius within ball still includes the center.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/around.ts
- size: line
- cause: zero treated as a negative radius
- confidence: sure

## The within diagnostic calls state-dependent weights without their patch state
- where: src/engine/mix/signals/bound-check.ts:53 (check)
- scenario: Cue a patch whose state initializer supplies an object with an enabled flag, and use a weight signal that reads that flag from setting.state for subjects near the edge. Probe across eight frames with a targetable subject just outside the bound. The diagnostic calls the signal with undefined state and can throw in a signal whose state access succeeds on every ordinary sample. A first-sight diagnostic should supply the patch's initial state in isolation.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound-check.ts
- size: function
- cause: diagnostic setting omits patch state
- confidence: sure

## The within diagnostic uses zero dt even under reduced motion
- where: src/engine/mix/signals/bound-check.ts:37 (check)
- scenario: With reduced motion enabled, cue a bounded weight that returns 0 when setting.dt is Infinity and otherwise returns 1. On a diagnostic frame a reachable subject just outside the bound causes a cutoff warning even though an ordinary first sample there would receive Infinity and return 0.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/bound-check.ts
- size: line
- cause: diagnostic bypasses dt policy
- confidence: sure

## A laned blend reruns its selector after an unrelated input changes
- where: src/engine/mix/signals/blend.ts:148 (revision)
- scenario: Warm a two-keys blend onto the lanes and use a selector that counts calls while returning 0.5, as in the blend tests. Between probes of the same subject on one frame, call set on a level the blend does not use. The lanes refill and invoke the selector again because the lane cache keys off the global input count. The same blend with lanes disabled reuses the read because none of its inputs changed. The separate revision counts also mean a lane read stamped after an unrelated report can miss the general cache when the selector first calls keep and sends the members off lanes in that frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/blend.ts
- size: function
- cause: lane and general caches use different input revisions
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 4 findings, files read: 4 -->
