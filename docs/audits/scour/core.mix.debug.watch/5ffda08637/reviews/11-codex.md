## A mix dropped before its first sync keeps primitive subjects indefinitely
- where: src/engine/mix/debug/early-reads.ts:23 (readEarly)
- scenario: Create a named string-subject mix on a shared transport, drop it before the first sync, then keep it as a stopped pose source and probe distinct string IDs from successive batches. Its sampled time stays NaN, so probe still calls readEarly after the transport starts. The dropped mix is no longer among the members passed to forgetEarly, so every ID is retained. The earlier ruling's first-sync cutoff never occurs for this mix.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts, src/engine/time/transport/joined.ts
- size: function
- cause: early-read tracking follows the stopped clock without a detach cutoff
- confidence: sure

## A held step ages reads made by its wake listeners as if they came from the preceding frame
- where: src/engine/mix/debug/hold.ts:301 (hold)
- scenario: Watch a live mix, take a hold, and register an onWake painter that probes an otherwise unnamed subject when step(16) moves the mix. The step stirs the mix and invokes the painter before ageEach advances the watcher frame counter, so the probe is filed under the preceding frame. At the next host sync the subject disappears from subjects(), even though that probe was only one frame ago.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: watcher frame advance follows synchronous wake notification
- confidence: sure

## The first watched read after a drop can report the held clock as the host timestamp
- where: src/engine/mix/debug/tap.ts:305 (recordFrame)
- scenario: Watch two mixes on one transport, hold it at rate zero after a sync at 100, and let the host sync at 200. Drop one mix before its first probe of that frame, then probe it where it stopped. The next sync delivers a watched frame stamped 100 from the dropped mix's stopped clock. The same probe made immediately before the drop would have been stamped 200, the actual host timestamp for that frame.
- evidence: read
- severity: low
- fix: src/engine/time/transport/joined.ts
- size: function
- cause: stopped mix retains only the virtual timestamp used by the hold
- confidence: sure

## Dropping a sibling can switch a live mix's current inspection to the historical pose
- where: src/engine/mix/debug/watch.ts:189 (register)
- scenario: Sync two mixes on a transport with history and a tape, probe the first, then make a late change to it in the same frame, such as fading a voice to rest immediately with mute. Drop the second mix and use the first mix's watched read(subject). The presence of the drop makes mix.project(now) select a numbered historical frame with a strict cut, omitting late changes. The default watched read should inspect the first mix's current state and should not change merely because an unrelated sibling dropped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current inspection uses a projection entry point with historical drop semantics
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 4 findings, files read: 4 -->
