## Watched poses split aliases when a class instance refers to a record elsewhere in the pose
- where: src/engine/mix/debug/clone.ts:194 (copiedNative)
- scenario: A custom patch returns one record-valued channel `data` with a plain record `point = { x: 1 }` and an instance of a data-only class `Selection` whose own field `point` holds that same record. To isolate the debugger behavior, the channel can use its documented `copy` hook to snapshot the point once and put it in both places. A watcher's `pose.data.point` and `pose.data.selection.point` are different objects because the class is cloned in its own native call, whereas structuredClone of the pose preserves their identity.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: native class cloning starts a separate object graph
- confidence: sure

## Inspecting an unsynced mix lets a channel copy callback change it
- where: src/engine/mix/debug/watch.ts:233 (register, Watched.read)
- scenario: Give a channel with a rest a custom `copy` callback that calls `mix.cue(...)` when enabled, then enable it after constructing the mix and call its watched entry's `read(subject)` before syncing. This branch calls `mix.pose()` without a read guard, so the callback can add a voice to the live mix. A normal `probe` guards the same callback and refuses the cue, as required for channel callbacks. Inspection also promises to leave the mix unchanged.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initial pose bypasses the read guard
- confidence: sure

## Mixes from two copies of blits can take separate debugger holds on one clock
- where: src/engine/mix/debug/watch.ts:255 (register, Watched.hold)
- scenario: Make a transport with copy A, and pass it to one listed mix from A and one from copy B of the same release. The public transport types match and both entries appear in the shared registry. Hold through A's entry. B's entry reports `held === false` and grants a second hold instead of throwing. Each copy gets a different controller for the same transport, and installing B's controller replaces the transport's active debug hook.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts, src/engine/mix/debug/hold.ts
- size: design
- cause: hold state is local to each loaded copy
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/watch.ts

<!-- done: 3 findings, files read: 4 -->
