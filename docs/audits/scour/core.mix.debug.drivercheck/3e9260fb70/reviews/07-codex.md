## The size check flags a bounded driver cache that takes longer than nine seconds to fill
- where: src/engine/mix/debug/drivercheck.ts:273 (checks)
- scenario: A driver keeps the last ten seconds of its own samples for a display and exposes the sample count through `size()`, as the checker asks. With `frames: 16` at rate 1, samples taken every frame fill that rolling cache at about ten seconds, independently of the mix's one-second history. The checker samples at about 3, 6 and 9 seconds and reports a retention problem even though the count levels off at the advertised window.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: engine history duration used as the driver cache warmup
- confidence: sure

## The size check can miss a growing log when one observation window falls between writes
- where: src/engine/mix/debug/drivercheck.ts:273 (checks)
- scenario: Use the sampled log from the conformance test that counts one retained entry per elapsed interval, but sample every five seconds and use `frames: 16`. With no eviction, the entry count grows without bound. The checker sees counts of 0, 1 and 1 at approximately 3, 6 and 9 seconds and reports no growth because it requires an increase in both fixed windows.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: both fixed windows must contain a size increase
- confidence: sure

## A rolling log can emit on the first sync after rebase without detection
- where: src/engine/mix/debug/drivercheck.ts:217 (checks)
- scenario: A driver declares output mode 'log' and keeps only its newest event. It normally adds an event when mix time advances, but a host-gap bug adds an extra event on the first sync after a five-second rebase. That event is visible on the first frame and replaced by the next advancing frame's regular event. The checker discards the first output and sees the expected log on every frame it compares. It should compare the zero-advance frame's log with the last pre-rebase log.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rebase ignores the first output for both output modes
- confidence: sure

## The seek probe for a non-restoring driver skips the first draw
- where: src/engine/mix/debug/drivercheck.ts:246 (checks)
- scenario: A non-restoring driver clears its pending write on seek, dereferences it if asked to draw at the seek position, and rebuilds it when playback advances. A scrubbing host following DriverRun.output's instructions calls frame immediately after the seek and gets a throw. The checker syncs to the next frame before calling the driver and misses the throw. It can draw at the seek position without comparing output.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: non-restoring seek resumes at the next sync before drawing
- confidence: sure

## Failed driver teardown can leave resources live while the checker reports success
- where: src/engine/mix/debug/drivercheck.ts:120 (checkDriver)
- scenario: A driver uses the documented close hook to release a native world, as the Rapier scene does. If release throws before freeing the world, the checker continues closing other runs and returns an empty problem list if playback passed. The teardown failure should appear in the problems even when all other runs can close normally.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: teardown errors are discarded
- confidence: sure

## Mismatch diagnostics can describe two different outputs identically
- where: src/engine/mix/debug/outputs.ts:57 (show)
- scenario: Use the existing driver-check test's two outputs, { x: undefined } alone and { y: undefined } shared. The checker correctly sees different fields, but its sentence says the shared driver puts out {} where the standalone driver puts out {}. The rendering should retain the field difference that triggered the sentence.
- evidence: read
- severity: low
- fix:
- size: function
- cause: JSON serialization elides undefined-valued fields
- confidence: sure

## A scene that reverses can make the checker seek to a frame that playback already discarded
- where: src/engine/mix/debug/driver-run.ts:50 (run.seek)
- scenario: Run a 16-frame scene whose output reads mix.now and whose frame work turns the mix rate from 1 to -1 once, after the eighth interval. It reaches its first mix time again by the end. Reverse syncs seek back and discard later numbered frames, including the original fourth frame, even with ample history. The checker mistakes the earlier host-frame index for a still-retained numbered frame and reports a seek throw for the driver. The probe should use a destination the engine can still seek to and compare against the corresponding playback.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts, src/engine/mix/debug/driver-replay.ts
- size: design
- cause: host frame order assumed to imply retained engine frame order
- confidence: sure

## A factory that fails after creating its mix can leave the mix registered
- where: src/engine/mix/debug/drivercheck.ts:104 (checkDriver)
- scenario: A scene creates its mix, stores it in the test fixture for inspection, and then throws while attaching a driver target. The mix is still reachable through the fixture and stays visible in watched() after checkDriver returns the setup error. The checker can close only runs that make returned, and the factory API gives setup no way to hand off cleanup before returning the run.
- evidence: read
- severity: low
- fix: docs/drivers.md
- size: design
- cause: teardown ownership starts only on successful construction
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 8 findings, files read: 5 -->
