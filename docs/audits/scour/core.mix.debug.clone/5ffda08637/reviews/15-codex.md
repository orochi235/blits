## Watched poses split aliases that pass through a class instance
- where: src/engine/mix/debug/clone.ts:157 (copiedNative)
- scenario: A custom channel returns `{ point, model: new Model(point) }`, where `point` is a plain coordinate record and `Model` stores it in a public field `point`. The debugger copies the outer record and then natively clones `model` in a separate graph. The watched pose has `value.point !== value.model.point`, whereas structuredClone drops the class prototype and preserves the shared point. A snapshot consumer reading or editing one path sees a different object at the other path.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: native subgraph clone bypasses the copy's identity map
- confidence: sure

## Watched pose types expose symbol fields removed by the snapshot
- where: src/engine/mix/debug/clone.ts:191 (properties)
- scenario: A channel returns a record with an enumerable symbol key holding a string, like the symbol-keyed channel record in test/engine/mix/debug/tap.test.ts. When the channel's declared type includes that field, a watcher can call `value[tag].toUpperCase()` and it typechecks. The snapshot leaves the key out and the call throws. The public Cloned type and its documentation in src/types/watch.ts expose the field even though the snapshot follows the guide's structuredClone rule.
- evidence: read
- severity: medium
- fix: src/types/watch.ts
- size: design
- cause: snapshot type retains symbol-keyed fields
- confidence: sure

## A transferred buffer view can erase the entire watched pose
- where: src/engine/mix/debug/clone.ts:335 (clonedView)
- scenario: A watched pose contains a scalar channel and metadata holding a Uint8Array or DataView whose buffer the host already transferred. The repository builds these leftover views in test/values/motion/testing-deep.test.ts:145. The loose copy keeps the detached backing buffer when native cloning refuses it, then tries to construct a fresh view on it. The constructor throws and copyPose returns an empty object, losing even the scalar channel. The snapshot should retain the refused view by reference and copy the rest of the pose.
- evidence: read
- severity: low
- fix:
- size: function
- cause: view reconstruction bypasses the loose copy's refusal handling
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts

<!-- done: 3 findings, files read: 2 -->
