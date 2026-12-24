## Copying a pose splits references shared between a class value and the surrounding pose
- where: src/engine/mix/debug/clone.ts:136 (copiedNative)
- scenario: A patch exposes a model class instance with an enumerable `position` record and exposes that same record as a separate channel. A watched probe loses `pose.model.position === pose.position` even though both paths in the returned pose reference the same record. Native cloning of the whole pose preserves the alias. Cloning the class by itself registers only the class root in the scratch graph.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: design
- cause: native subtree cloning uses a separate identity map
- confidence: sure

## A watched pose shares its captured bytes with the host and other watchers
- where: src/engine/mix/debug/frame.ts:26 (copyPose)
- scenario: Use the shared Uint8Array channel storage exercised in test/engine/mix/debug/clone.test.ts. After a watched probe returns, the host writes to the channel's shared bytes before the next sync delivers the frame. The recorded pose reflects those later writes. A first watcher can also change the bytes the second watcher sees by writing through its frame's view, despite watch giving each watcher its own frame records.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: pose copies clone shared buffer wrappers while retaining their storage
- confidence: sure

## A fold can mutate the patch through shared bytes inside a copied plain record
- where: src/engine/mix/debug/clone.ts:215 (copy)
- scenario: Use the nested shared byte record from test/engine/mix/debug/clone.test.ts as a plain-object channel value in a custom mutating fold. Writing the accumulator's `bytes[0]` also changes the source record's storage. The same write through a copied channel whose value is the view itself stays private.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: line
- cause: the plain object path skips shared storage isolation
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts

<!-- done: 3 findings, files read: 2 -->
