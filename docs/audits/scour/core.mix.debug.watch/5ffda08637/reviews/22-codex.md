## Probes from a booker age one frame too soon
- where: src/engine/mix/debug/tap.ts:52 (fit)
- scenario: Watch a mix. During a sync, a booker's take callback probes a subject that no voice explicitly names. Do not read the subject again. At the end of the next sync, subjects() omits it, even though it was read in the immediately preceding frame. The booker runs after the transport has moved to the new frame but before fit increments the counter that recordFrame uses to date the read.
- evidence: read
- severity: medium
- size: function
- cause: read age advances after new-frame callbacks
- confidence: sure

## A cross-mix probe during watcher delivery can publish the same frame twice
- where: src/engine/mix/debug/tap.ts:321 (flush)
- scenario: Watch A and B on one transport, in that member order, and probe both after sync(0). In B's watcher, probe A. During sync(16), A's frame has already been sent when B's watcher runs, but the clock still stands at 0. A's probe opens a second pending frame with the already delivered sequence. At sync(32), A's watcher receives that same sequence again, as a separate frame instead of one record for all its reads in that frame.
- evidence: read
- severity: medium
- size: design
- cause: per-mix delivery clears the frame before cross-mix callbacks finish
- confidence: sure

## A mix dropped before its first sync keeps accumulating primitive reads
- where: src/engine/mix/debug/early-reads.ts:21 (readEarly)
- scenario: On an unsynced transport without history, drop a mix keyed by strings, retain it to show its stopped pose, and probe successive string IDs. Dropping snapshots its NaN clock, so the ordinary probe continues calling readEarly and the primitive set grows with each distinct ID. The first-sync ruling does not cover this sequence because the dropped mix cannot sync again, and future syncs on its former transport no longer include it in forgetEarly.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts, src/engine/time/transport/joined.ts
- size: function
- cause: early read tracking outlives the ability to sync
- confidence: sure

## A role probe can list a subject that the same watched entry says it has never read
- where: src/engine/mix/debug/watch.ts:179 (register, Watched.knows)
- scenario: Watch a mix before its first sync. Preview a role with no explicit subjects list using probe('x', undefined, { role: 'edge' }). The tap records the probe and subjects() lists 'x', but knows('x') remains false. The role branch returns the rest pose before readEarly runs, whereas an ordinary probe of the same subject before the first sync makes it known.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts, src/engine/mix/debug/early-reads.ts
- size: design
- cause: lookup assumes every live host probe links a subject
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 4 findings, files read: 4 -->
