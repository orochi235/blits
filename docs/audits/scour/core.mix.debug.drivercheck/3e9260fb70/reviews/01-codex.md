## A nested cumulative log still makes baseline memory grow quadratically
- where: src/engine/mix/debug/outputs.ts:83 (Baseline.push)
- scenario: A driver returns the documented cumulative output as a record such as { events: log } and appends a new plain record each frame. A 10,000-frame check keeps roughly 50 million cloned event records because the first nested-log output immediately disables compression. The same log returned directly gets compact storage.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: prefix storage only recognizes top-level arrays
- confidence: sure

## A single-entry rolling log can publish once on pause and pass
- where: src/engine/mix/debug/outputs.ts:129 (hasRing)
- scenario: A bounded event log retains only its latest event in a one-element array. It replaces that event once on entering pause, then holds steady. The baseline cannot classify the array as a rolling log, and the paused change is a replacement, so the checker adopts it as the reference and misses the emission.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: output shape cannot identify a one-slot log
- confidence: sure

## Rolling-log detection can reject correct per-frame write-ahead
- where: src/engine/mix/debug/outputs.ts:150 (rolling)
- scenario: A driver reports the two positions it wrote for the current and next sample each frame, [m.played, m.played + 16] while playing at rate 1 and [m.played, m.played] while paused. At the ordinary 16 ms cadence every adjacent playing frame overlaps by one position, so the checker classifies the output as a cumulative log and flags the legitimate first paused rewrite.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: rolling overlap is used as a proxy for output semantics
- confidence: sure

## The pause check can miss a nested log rewrite on the first paused frame
- where: src/engine/mix/debug/outputs.ts:102 (Baseline.cumulative)
- scenario: A driver exposes { events: log } and appends a new event every playing frame. On the first paused frame it accidentally clears the log or replaces it with a one-event log, then does nothing. The baseline tests nested arrays only for rolling shifts, and the paused change fails the append test, so the lost events are silently accepted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nested log growth is checked only at the pause transition
- confidence: sure

## Driver checks leave Rapier worlds allocated
- where: src/engine/mix/debug/drivercheck.ts:167 (checkDriver)
- scenario: Run the repository's Rapier conformance scene. Each invocation of make builds a physics world, but the checker only calls sim.mix.close(), which unregisters the mix. It never calls sim.close(), which frees the live Rapier world and releases the physics subscriptions. Repeating checks leaves WASM allocations behind.
- evidence: read
- severity: medium
- fix: packages/rapier/test/conformance.test.ts
- size: design
- cause: DriverRun has no driver teardown hook
- confidence: sure

## The two-seek check can finish without driving a frame after either seek
- where: src/engine/mix/debug/drivercheck.ts:355 (seeksAgain)
- scenario: Use the supported restoring scene that starts at rate 0. Every recorded frame has the same mix time, so the numeric forward seek makes run.seek return frames and first starts at frames + 1. A driver whose second onSeek notification leaves a bad pose for its next frame is never asked for that frame in this check.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the seek target consumes the comparison window
- confidence: sure

## An unbounded log gaining one entry per second passes the size check
- where: src/engine/mix/debug/drivercheck.ts:315 (checks)
- scenario: At rate 1 and the default 240 frames, a driver retains one emitted event per second forever and reports the log length in size(). The second sample is only 7.68 seconds after the first, so the cache grows by seven or eight entries and the checker returns no growth problem.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed tolerance exceeds growth in the sampling interval
- confidence: sure

## The size check flags a bounded history window at a slow valid rate
- where: src/engine/mix/debug/drivercheck.ts:311 (checks)
- scenario: Extend the repository's slow-scene retention fixture to rate 0.001, keeping one entry per frame over the last 1000 ms of mix time. The capped warmup reaches only about 300 ms of mix time, so the 480 additional default frames all increase the count as the bounded window fills. The checker reports a leak even though the retained count plateaus.
- evidence: read
- severity: low
- fix:
- size: function
- cause: capped warmup is treated as a filled history window
- confidence: sure

## Shared transport parity can pass without testing multiple members
- where: src/engine/mix/debug/drivercheck.ts:71 (run)
- scenario: A driver appears to work alone and on a transport with one member, but reads the first listed mix on the transport instead of the mix it was constructed for. It writes the wrong pose when hosted alongside another named mix, and the parity check passes because its transport only hosts the scene mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared mode creates a transport with one member
- confidence: sure

## The size check constructs a short-history scene even when size is absent
- where: src/engine/mix/debug/drivercheck.ts:303 (checks)
- scenario: A restoring scene needs at least two seconds of supplied history for its two-second rewind buffer and rejects shorter setup in make(). It gives no size callback and succeeds in the ordinary checks, but the checker still constructs an extra scene with history.ms set to 1000 and reports a failure from a check the scene did not opt into.
- evidence: read
- severity: low
- fix:
- size: function
- cause: size capability is checked only after constructing the short-history run
- confidence: sure

## Files read

src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 10 findings, files read: 2 -->
