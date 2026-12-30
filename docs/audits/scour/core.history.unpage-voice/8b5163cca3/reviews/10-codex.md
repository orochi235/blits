## Two leavings in one paused frame can overwrite each other across expiry passes
- where: src/engine/history/leave-expiry.ts:31 (watchLeavings)
- scenario: Probe a subject before pausing. In one paused frame, drop it, probe it again and drop it again. Keep syncing until the frame falls into a gap while an earlier frame in the first life's span remains resident. The second life can expire as a hole while the first is kept. After playback resumes and the first life also expires, its separate batch writes the same left key and frame, replacing the second life in a store that keeps one row per key and frame. A later preparation cannot recover both leavings.
- evidence: read
- severity: medium
- fix: src/engine/history/page-records.ts
- size: design
- cause: same-frame leaving aggregation is scoped to one expiry pass
- confidence: sure

## A restore callback can recursively restore the same prepared archive
- where: src/engine/history/unpage.ts:213 (unpage)
- scenario: On a shared transport, give one patch an unpack callback that reads the second mix with `project(t).probe(subject)` at a recorded time outside memory. Prepare that time and seek there. The unpack runs while the page is still prepared and the old floor is still active. Projecting the second mix calls cover on the same transport and stages the first mix again, invoking the same unpack until the stack overflows.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: archived projections reenter an in-progress transport restore
- confidence: sure

## A callable pose value makes a history store fail while paging a snapshot
- where: src/engine/history/pack.ts:136 (packHeld)
- scenario: Use the patch from test/engine/history/tape/project.test.ts's callable replacement snapshot case with a memory store and keyOf. Its keep counter is plain data, and the pose contains a callback on a last channel. Drop the subject after a probe and sync beyond the retention window. Packing the leaving recursively packs its snapshot and sends the callback through structuredClone, which throws DataCloneError. The same snapshot is supported by in-memory history, and the store-backed cue accepts the patch.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/types/history.ts
- size: design
- cause: runtime snapshot output is required to be structured-cloneable at expiry
- confidence: sure

## Repacking after a nested keep owner is collected can consume the next owner's value on revival
- where: src/engine/history/pack.ts:219 (restoreKeeps)
- scenario: Extend the nested keep case in test/engine/history/unpage-voice.test.ts with an additional sibling after the outer keep. Archive the record, discard the old inner owner while the patch retains the outer and sibling owners, and restore after the inner owner is collected. Restore drops the inner value but retains the outer owner's span of one. Repage that record, then revive it with a descriptor that builds a fresh patch and initializes the inner keep again. The outer initializer receives the sibling's saved entry as its subtree, and the actual sibling loses its saved value.
- evidence: read
- severity: low
- size: function
- cause: keep subtree lengths still count skipped weak owners
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 4 findings, files read: 4 -->
