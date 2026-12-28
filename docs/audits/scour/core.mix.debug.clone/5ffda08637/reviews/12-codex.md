## The watched-pose API promises symbol fields that the snapshot omits

- where: src/engine/mix/debug/clone.ts:24 (clonePose)
- scenario: Use the plain `info` channel record from the symbol-key test in `test/engine/mix/debug/tap.test.ts`, with a declared `[tag]: number` field. A watch callback can read `frame.probed[0]?.pose.info?.[tag]` as a number when the frame and channel exist, but the field is absent. The test expects the omission and the patch library guide describes structured cloning, so the public `Cloned` type and its documentation should describe that behavior.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: design
- cause: the mapped type and its documentation retain symbol keys
- confidence: sure

## Watched poses break cycles that pass through a cloneable class instance

- where: src/engine/mix/debug/clone.ts:155 (copiedNative)
- scenario: Use a class instance as a channel value, as documented by `Probed.pose` and exercised by the `Tint` case in `test/engine/mix/debug/tap.test.ts`. Give the channel a plain record containing the instance and let the instance's own data point back to that record, as in a parent record with a child instance. A watcher gets a plain copy of the instance, but following the child's parent reaches a second copy of the record. The child should point back to the surrounding copied record, as it would under a structured clone of the pose.
- evidence: read
- severity: low
- fix:
- size: design
- cause: native subgraph cloning ignores the existing copy table
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts

<!-- done: 2 findings, files read: 2 -->
