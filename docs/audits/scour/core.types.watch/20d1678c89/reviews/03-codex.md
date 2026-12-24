## Watched poses type callable data as absent even though the debugger retains it
- where: src/types/watch.ts:213 (Cloned)
- scenario: Use a custom channel with the writable rest record documented by the patch library's debugger snapshot policy, such as the `{ points: [0], format: String, tag }` record in `test/engine/mix/debug/clone.test.ts`. A watcher receives the original callable `format` value in its snapshot because the loose copy keeps it by reference. The mapped type deletes `format` and the direct callable branch gives `never`, so typed watchers cannot use the retained formatter.
- evidence: read
- severity: low
- fix:
- size: design
- cause: clone type models functions as removed instead of retained
- confidence: sure

## Watched poses promise structuredClone semantics for enumerable symbol keys that snapshots retain
- where: src/types/watch.ts:194 (Probed.pose)
- scenario: Use the symbol-keyed record `{ [Symbol('s')]: 1, plain: 2 }` from `test/engine/mix/debug/clone.test.ts` as a custom channel's value. A debugger reading the pose with `Reflect.ownKeys` sees the symbol, because `clonePose` reaches the symbol loop in `properties` with loose copying enabled. The documented structuredClone copy omits that key, as the test's strict clone does.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: debugger snapshots use the symbol-preserving copy policy
- confidence: sure

## The subject list includes subjects of pending voices
- where: src/types/watch.ts:84 (Watched.subjects)
- scenario: Cue a voice for subject B with a start time in the future and inspect the subject list before that time without probing B. The documented rule lists subjects of voices still playing and recent host reads. The implementation returns B immediately because `cuedSubjects` filters out only voices in state `done`. A debugger using the documented list to identify currently playing subjects includes B before it starts.
- evidence: read
- severity: low
- fix:
- size: line
- cause: documentation omits pending voices
- confidence: sure

## Files read
src/types/watch.ts

<!-- done: 3 findings, files read: 1 -->
