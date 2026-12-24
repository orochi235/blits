## Watched poses split aliases that pass through class instances
- where: src/engine/mix/debug/clone.ts:136 (copiedNative)
- scenario: Extend the Tint channel value used in test/engine/mix/debug/tap.test.ts to hold a mutable color record and expose that same record as another channel in the pose. A watched probe copies the Tint instance with a separate structuredClone call, while copying the other channel through the pose's scratch table. The watcher sees two distinct color records. Cloning the whole pose with structuredClone keeps them identical, as the debugger snapshot contract promises.
- evidence: read
- severity: low
- fix: test/engine/mix/debug/clone.test.ts
- size: design
- cause: native subtree clones bypass the enclosing alias table
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts

<!-- done: 1 findings, files read: 2 -->
