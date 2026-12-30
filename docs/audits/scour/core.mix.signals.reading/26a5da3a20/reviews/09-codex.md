## A throwing blend selector can leave its mix permanently non-inert
- where: src/engine/mix/signals/blend.ts:299 (blended)
- scenario: On a history-free mix with lanes off, blend two frozen patches with `scale(slew(level(0.75), { from: 0.25, riseMs: 100 }), 0, 1, { curve })`. Let `curve` throw on its first call and return its argument thereafter. The failed sample keeps the slew's moving flag without counting it. Retry at the same mix timestamp, then sync and probe until the slew settles. The retry sees the flag already set and adds nothing, while settling subtracts one. The resulting negative count prevents the mix from becoming inert after the selector lands and both patches are at rest.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: follower flag survives an exception that discards its count
- confidence: sure

## Projecting a blend strips methods from class instances kept by the selector
- where: src/engine/mix/signals/blend.ts:393 (copySelectorKeeps)
- scenario: Have a selector keep a helper class instance through `setting.keep` and call one of its methods to get a value in 0..1. Probe the live mix, then project forward and probe the same subject so the selector has to run again. The live selector can still call the method, but the projection copies the kept entry through `cloneApart`, which turns the instance into a plain object, and installs that copy before running the selector. The projected probe throws. The same instance must remain usable under the engine's class-by-reference decision for kept samples.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: selector copies use structured-clone semantics for class instances
- confidence: sure

## A blend selector and a member patch can overwrite each other's kept state
- where: src/engine/mix/signals/blend.ts:297 (blended)
- scenario: Reuse a stateful helper that increments a counter kept under its own function object. Call it from the blend selector to return the counter divided by ten, and call it from a member's patch to get that patch's own count. On the first probe the selector advances its counter to 1 and the patch reads and advances the same object to 2. On the next frame the selector therefore advances to at least 3 instead of 2. Selector keeps should belong to the blend, and patch keeps to the member voice, so sampling a member patch should leave the selector's counter alone.
- evidence: read
- severity: medium
- fix: src/engine/voice/sample-setting.ts, src/engine/history/history.ts
- size: design
- cause: blend and voice state use the same keep map and owner keys
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 3 findings, files read: 4 -->
