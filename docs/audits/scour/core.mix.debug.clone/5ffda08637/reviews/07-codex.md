## A watched pose splits an object shared by a class value and another channel
- where: src/engine/mix/debug/clone.ts:136 (copiedNative)
- scenario: Extend the documented watched class-channel case, exercised with Tint in test/engine/mix/debug/tap.test.ts, so that a Tint has a plain RGB object and a second channel in the same pose holds that same RGB object. The native clone of Tint makes its own copy of RGB without registering it in the outer graph. The other channel gets a separate RGB copy. The two paths should reference the same copied RGB, as they do after structured-cloning the pose as a whole.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: native subtree clones have a separate identity table
- confidence: sure

## Watched poses keep symbol-keyed plain-object fields that structuredClone drops
- where: src/engine/mix/debug/clone.ts:172 (properties)
- scenario: Return a channel value shaped like the plain object with a symbol-keyed field in test/engine/mix/debug/clone.test.ts, with an enumerable symbol key alongside a string key. A frame watcher sees the symbol key in Reflect.ownKeys because the loose copy explicitly walks symbol keys. The documented structured-clone snapshot should include only the string key. This field is on a plain object and its value is an ordinary number.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/frame.ts
- size: design
- cause: debugger snapshots share the fold copy's symbol-key policy
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts

<!-- done: 2 findings, files read: 2 -->
