## The seek check skips the first scrub draw for drivers whose output stays sent
- where: src/engine/mix/debug/drivercheck.ts:246 (checks)
- scenario: Adapt the particle emission scene from packages/quarks/test/conformance.test.ts with a write that throws only while drawing the frame reached by a backward seek. The checker next syncs frame back + 1 before calling frame(), so it misses the throw a host sees when it follows DriverRun.output's instruction to draw immediately after a seek. The already-emitted particles need no equality check, but the draw still needs to run.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: drawing the seek destination is tied to output comparison
- confidence: sure

## Driver comparison treats DataView output with different bytes as equal
- where: src/engine/mix/debug/drivercheck.ts:167 (checks)
- scenario: The earlier ruling says no repository code produces this output, but the snapshot test named "isolates shared output bytes while keeping their views and aliases" in test/engine/mix/debug/drivercheck.test.ts constructs an output with a DataView window. Return that window as the scene's frame output, with a different byte when opts.transport is set. The snapshot preserves the different byte, but same sees two objects with no enumerable keys and the transport check passes. It should report the changed output.
- evidence: read
- severity: low
- fix: src/engine/history/history.ts
- size: function
- cause: enumerable-key comparison ignores DataView bytes
- confidence: sure

## The checker can report a full-sized cache as growing during very slow playback
- where: src/engine/mix/debug/drivercheck.ts:265 (checks)
- scenario: Run the bounded cache scene from test/engine/mix/debug/drivercheck.test.ts at rate 0.001 with frames: 240. It stores one entry per frame and expires entries after 1,000 mix milliseconds. The warm-up cap of 18,750 frames advances only 300 mix milliseconds, and both following 480-frame windows still precede the first expiration. The checker reports growth even though the cache levels off when its one-second window fills. The driver guide requires support at any rate.
- evidence: read
- severity: low
- fix:
- size: function
- cause: warm-up cap can expire before the history window fills
- confidence: sure

## The seek checks reuse frame numbers from playback a reversing scene has already discarded
- where: src/engine/mix/debug/driver-run.ts:50 (run.seek)
- scenario: A restoring scene probes its mix after each sync and switches to rate -1 halfway through a 32-frame run, a playback operation documented in src/types/mix.ts. The reverse syncs seek back and discard frames ahead. The checker later requests the number it saved for frame 8 on the original forward pass. That number either no longer exists or identifies a frame from the return trip after reuse. The checker can report a seek throw or compare against the original frame 8 despite having landed elsewhere. It should check a destination that still identifies the intended frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts, src/engine/mix/debug/driver-replay.ts
- size: design
- cause: cached frame numbers outlive the recorded future they name
- confidence: likely

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 4 findings, files read: 5 -->
