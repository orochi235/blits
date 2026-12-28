## Watched pose copies disagree with the public symbol-key contract
- where: src/engine/mix/debug/clone.ts:24 (clonePose)
- scenario: In the symbol-field case in test/engine/mix/debug/tap.test.ts, a patch returns a plain channel record with symbol-keyed metadata. The host probe sees it, and Cloned promises those enumerable keys, but every watcher gets a pose without them. The runtime behavior is explicitly tested and agrees with the patch-library guide, so the public watch type and its documentation need to describe the omission.
- evidence: read
- severity: medium
- fix: src/types/watch.ts
- size: design
- cause: the public watch type models symbols that the snapshot omits
- confidence: sure

## Watched poses split references shared across a class field and a plain field
- where: src/engine/mix/debug/clone.ts:155 (copiedNative)
- scenario: Adapt the watched Tint class in test/engine/mix/debug/tap.test.ts by giving it an own palette field and using a last channel whose value is a Map with entries for both the tint and that same palette. The live Map contains one palette, but in the watched Map the tint's palette and the standalone palette are different objects. A structured clone of the whole Map preserves that relationship.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: per-instance native clone starts a separate reference table
- confidence: sure

## A nested class value loses its methods in a live pose
- where: src/engine/mix/debug/clone.ts:230 (copy)
- scenario: Use the Tint class from test/engine/mix/debug/tap.test.ts as the nested value in a plain record used as a custom channel's rest, with a scale and no channel copy. An empty mix's probe builds the rest through blanks and copy. Calling pose.paint.tint.shifted(1) typechecks but throws because the copier turned tint into a plain record. A Tint used as the entire rest still has shifted, and the patch guide says other kinds are kept by reference during pose copies.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: nested fold values use the debugger's native-clone fallback
- confidence: sure

## A current-time projection can strip methods from a patch result
- where: src/engine/mix/debug/clone.ts:242 (copySample)
- scenario: Cue a duration patch returning the Tint class used in test/engine/mix/debug/tap.test.ts on a last<Tint>() channel, sync and probe a subject, then call project(m.now).probe(subject). The live probe's tint has shifted(), but the current projection copies the already-read delta through copySample and reuses it, returning a plain tint whose shifted() call throws. The projected probe has the same pose type and promises to read the current pose.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: function
- cause: cached delta copy flattens instances that the live last channel retains
- confidence: sure

## Files read
src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts

<!-- done: 4 findings, files read: 2 -->
