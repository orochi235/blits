## Watched pose types expose symbol-keyed fields that the snapshot removes
- where: src/engine/mix/debug/clone.ts:24 (clonePose)
- scenario: Use the symbol-keyed `info` value from the watched-pose test in `test/engine/mix/debug/tap.test.ts`, declaring `info` as `typeof value` in the pose. After narrowing `info`, a watcher can call `info[tag].toFixed()` because `Cloned` gives the field type `number`. The snapshot removes the key, so that call throws. The watched pose type should omit the symbol key.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: design
- cause: Cloned retains keys the debugger filters out
- confidence: sure

## Copying a class-valued channel separates its fields from aliases in the same record
- where: src/engine/mix/debug/clone.ts:155 (copiedNative)
- scenario: Extend the class-valued watched pose in the `Tint` test in `test/engine/mix/debug/tap.test.ts` with an ordinary shared color record. Use a single `last()` channel holding `{ tint, color }` where `tint.color === color`. The class is cloned in a separate native operation, so its copied color is distinct from the copied outer color. A debugger inspecting references sees two colors, and updating one on its private snapshot leaves the other unchanged. A structured clone of the record keeps both references pointing at the same copied color.
- evidence: read
- severity: low
- fix:
- size: design
- cause: native subtree cloning only registers the subtree root
- confidence: sure

## A previously copied resizable buffer makes its next view fixed-length
- where: src/engine/mix/debug/clone.ts:337 (clonedView)
- scenario: Use the resizable host buffer exercised by `test/engine/history/host-equal.test.ts` in a host record that stores both the buffer and a length-tracking `new Uint8Array(buffer)`, in that order. A host snapshot with an earlier stable enumerable getter stays on the incremental path, where the buffer is already registered when the view is copied. Growing the copied buffer leaves the copied view at its old length. A native clone preserves tracking. The same order dependency exists in debugger pose copies, which always use the incremental path for a plain record.
- evidence: read
- severity: low
- fix:
- size: design
- cause: reconstructing a view on a registered buffer always supplies an explicit length
- confidence: sure

## A detached view can erase the rest of a watched pose
- where: src/engine/mix/debug/clone.ts:337 (clonedView)
- scenario: Use the detached Uint8Array or DataView left after the transfer in `test/values/motion/testing-deep.test.ts` in a pose snapshot alongside an ordinary numeric field. The clone of the backing buffer fails and the loose path retains the detached buffer. Rebuilding the view on that buffer then throws outside the native-copy catch, so `copyPose` delivers an empty object and loses the numeric field too. The debugger's fallback should retain the refused view and preserve the other fields.
- evidence: read
- severity: low
- fix:
- size: function
- cause: view reconstruction bypasses the loose copy fallback
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts

<!-- done: 4 findings, files read: 2 -->
