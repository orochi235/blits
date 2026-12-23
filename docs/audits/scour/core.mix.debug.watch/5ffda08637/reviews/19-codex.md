## Dropping an unwatched mix throws after detaching it
- where: src/engine/mix/debug/tap.ts:252 (retireTap)
- scenario: Drop an ordinary mix from its transport without ever calling watch, or after stopping its last watcher. takeOff removes and detaches the mix, then retireTap treats the missing tap as if it had no pending frame and dereferences it. The drop throws and skips unwait and the rest of the caller's drop work.
- evidence: read
- severity: high
- size: line
- cause: optional chaining followed by a null-only comparison
- confidence: sure

## A watcher on one mix can make another delivery for the same frame
- where: src/engine/mix/debug/tap.ts:72 (flushEach)
- scenario: Watch two mixes on one transport, read both, and have the second mix's watcher probe the first to compare poses. On the next sync the first mix is flushed first. When the second watcher probes it, its own delivery guard is already clear and the clock still stands at the old sequence. The probe creates another pending record for that sequence, which is delivered as a second frame or left pending until the next sync.
- evidence: read
- severity: medium
- size: design
- cause: delivery guard only covers the mix whose callback is running
- confidence: sure

## A stepped frame inherits the timestamp of a previous host sync
- where: src/engine/mix/debug/tap.ts:305 (recordFrame)
- scenario: Start watching an ordinary mix, sync at 100, then hold and step 50 ms with the underlying clock running at 1. The step syncs the mix in a new frame at 150. Probe it and step again to deliver that frame. The watcher reports timestamp 100 because it still uses the last intercepted sync, although the stepped frame's sync was at 150. Starting the same watch just after the sync at 100 reports 150.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts
- size: function
- cause: host timestamp override survives debugger-generated frames
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 3 findings, files read: 4 -->
