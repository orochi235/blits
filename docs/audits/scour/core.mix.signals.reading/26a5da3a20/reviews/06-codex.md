## Blend projections lose the prototype of a selector's kept class instance
- where: src/engine/mix/signals/blend.ts:391 (copySelectorKeeps)
- scenario: A blend selector keeps an instance with a method via `setting.keep(owner, () => new Calibration())` and calls that method to compute its weight. Probe once, then project to a later time. The projection hydrates the selector's saved state with `cloneApart`, which flattens the instance, and `putKeeps` installs that flattened value before the selector runs. The method call throws. The engine's copy rule says the instance should retain its class and be kept by reference. A kept plain record with a callback can also make this copy throw directly.
- evidence: read
- severity: medium
- size: function
- cause: selector state uses the structured-clone copier instead of the engine's state copier
- confidence: sure

## A callback crossing out of a role probe can still route back into the role copy
- where: src/engine/mix/signals/reading.ts:70 (readLive)
- scenario: A role probe of mix A calls an ordinary probe of mix B on a separate transport. B's callback probes a different subject of A. Entering B clears the spatial projection context and sets `live` to true, but leaves the role-copy map installed. A's inner probe is routed to the isolated copy by `roleCopy`, so B can read A's copied state while that copy's callbacks run with live-read bookkeeping. B's ordinary live read should see A's live state, with the role context restored when B returns.
- evidence: read
- severity: medium
- size: line
- cause: live-read suspension omits roleCopies
- confidence: sure

## A throwing blend selector can leave its follower count permanently negative
- where: src/engine/mix/signals/blend.ts:297 (blended)
- scenario: Use a reporting `input` as a blend selector that reads a `slew` from 0 toward 1, then throws once after reading it. The follower sets its kept `moving` flag and increments the in-progress count. The `finally` preserves the kept state but the throw bypasses the count commit. Retry the probe and advance until the follower reaches 1. The retry sees the flag already set and adds nothing, then landing subtracts one. Even after the selector has settled, `steadyWeight` rejects the blend because its follower count is -1.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/follow.ts
- size: function
- cause: selector failure preserves follower state without its matching count
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 3 findings, files read: 4 -->
