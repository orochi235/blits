## Watched pose snapshots retain enumerable symbol keys
- where: src/types/watch.ts:193 (Probed.pose)
- scenario: Probe into a pose with an enumerable symbol-keyed field like the plain record in the clone tests. A debugger expecting the documented structuredClone behavior can enumerate the snapshot and find the symbol and its value, which structuredClone omits. clonePose uses the loose property walker, which copies enumerable symbol keys.
- evidence: read
- severity: medium
- fix: src/types/watch.ts, src/engine/mix/debug/clone.ts
- size: function
- cause: shared loose copy policy retains symbol keys
- confidence: sure

## Probed.pose hides callable values that watcher snapshots retain
- where: src/types/watch.ts:197 (Probed.pose)
- scenario: The watch test “copies the rest of a pose that holds what cannot be copied” probes into an output with an ordinary callback field and gets the same callback back in the frame. With that field declared in the pose type, Cloned removes it and a debugger has to cast to inspect it. The patch-library guide explicitly promises to retain values the clone cannot copy by reference, while this declaration and its documentation describe the snapshot as plain data.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: design
- cause: clone type assumes callable values are omitted
- confidence: sure

## Watched.kinds documents a missing kind where a vector fallback is reported
- where: src/types/watch.ts:66 (Watched.kinds)
- scenario: Watch a kit containing a vector built with a scalar channel that has no kind. The vector itself has no kind, so a debugger following the documented undefined check treats it as unclassified. Registration actually returns a synthesized label such as `vec(2)`.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: documentation omits debugger vector fallback
- confidence: sure

## Watched.subjects describes playing voices but also includes pending cues
- where: src/types/watch.ts:84 (Watched.subjects)
- scenario: Cue a voice with explicit subjects against a mark that has not been announced, as in the score guide's pending-voice example. Before probing any of those subjects, the debugger can already see them through subjects(), even though the voice has not started. The declaration describes the result as subjects of playing voices plus recent host reads, which makes a debugger using it to identify subjects already playing show the pending subjects early.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: documentation treats cued and playing as equivalent
- confidence: sure

## A retained Watched entry can throw when watch or hold is called after close
- where: src/types/watch.ts:76 (Watched.watch, Watched.hold)
- scenario: A debugger retains an entry from Registry.entries(), the host closes the mix, and the debugger tries to watch or hold it. The closed-entry test confirms both calls throw. The watch contract promises an unsubscribe, and the hold contract lists an existing hold and a dropped mix as throw cases, without describing the closed-entry case.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: undocumented closed-entry guard
- confidence: sure

## Files read

src/types/watch.ts

<!-- done: 5 findings, files read: 1 -->
