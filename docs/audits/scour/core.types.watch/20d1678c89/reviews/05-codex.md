## Cloned poses expose inherited class getters that snapshots omit
- where: src/types/watch.ts:246 (Cloned)
- scenario: The watched-pose class example in test/engine/mix/debug/tap.test.ts uses a Tint channel. Give Tint a conventional prototype getter named saturation that returns a number from its own fields. A typed watcher can call saturation.toFixed() on the recorded tint. The class instance takes the native structuredClone path, which copies its own fields and leaves the prototype getter behind, so the call throws. The snapshot type should require checking that the property survived. This getter has a stable answer and no side effects.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: keyof includes inherited non-method properties
- confidence: sure

## Hold.setGrid rejects the original typed mix it is meant to configure
- where: src/types/watch.ts:314 (Hold.setGrid)
- scenario: With two typed mixes on a shared transport with no transport grid, take a hold and pass one original Mix<Part, Pose> to setGrid(10, mix). This is the per-mix operation documented on setGrid, and the implementation checks membership by object identity. The signature instead requires Mix<unknown, unknown>, whose cue accepts specifications with arbitrary subjects and poses. Strict TypeScript rejects the typed mix, forcing the caller to recover the same object from hold.mixes or cast it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: grid selector requires a widened mix interface
- confidence: likely

## Watched.kinds documents an absent kind for vectors reported with a synthetic kind
- where: src/types/watch.ts:66 (Watched.kinds)
- scenario: Wrap a custom numeric channel whose optional kind is omitted with vec(3, channel). The resulting channel has no kind, yet register reports "vec(3)". A debugger following the declaration's promise that undefined identifies channels without a kind categorizes that vector as a named channel. Document the synthetic vector label so callers can interpret it correctly.
- evidence: read
- severity: low
- fix:
- size: line
- cause: documentation omits the vector fallback
- confidence: sure

## Files read

src/types/watch.ts

<!-- done: 3 findings, files read: 1 -->
