## Seeking back makes GPU weight timing unavailable to an existing CPU record
- where: src/gpu/reads.ts:283 (Reads.sample)
- scenario: Enable tape history and disable lanes. Cue a looping shader voice at mix time 0, CPU-probe it at 10, then let the GPU alone fold it at 20 and 40. Seek back to 35 and CPU-probe the same subject before another GPU fold. Reads.back leaves the GPU step origin at 20 and clears its probe timestamp. Reads.sample returns that origin paired with NaN, which the existing-record handoff in src/engine/fold/contribution.ts rejects via its probe-time comparison. The existing CPU record falls back to its own step origin at the cue, so a weight signal reading dt gets 35 instead of 15. A newly created CPU record accepts the same sample through the different check in src/engine/voice/records/held.ts.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/voice/records/held.ts
- size: function
- cause: invalidating the probe timestamp also invalidates the handoff of a valid step origin
- confidence: sure

## Reusing a registered subject within one frame grows the GPU drop log per reuse
- where: src/gpu/reads.ts:191 (Reads.drop)
- scenario: On a history-enabled GPU mix with a looping shader voice weighted by a per-subject function, advance past the first retained frame and fold a registered cell. Recycle that cell repeatedly by calling drop(cell) and requesting the GPU channel again before the next sync. Drop invalidates the GPU fold through the mix frame counter, but every drop has the same transport sequence. Each successful fold restores a sample and the next drop appends another snapshot at that same sequence. Seeking only distinguishes whether that entire sequence is ahead of the destination and restores the first snapshot when crossing it, so the additional snapshots can accumulate without adding any seekable state. This is especially persistent on a paused mix or with paged history.
- evidence: read
- severity: low
- size: line
- cause: repeated drops append redundant snapshots for the same transport sequence
- confidence: sure

## A staggered loop can enter its next pass early on the GPU
- where: src/gpu/row-clock.ts:50 (rowClock)
- scenario: Use the shader and named stagger from test/gpu/stagger.gpu.ts's fractional-stagger pass test, with a 1000 ms loop and the second subject delayed by 1500.3 ms. Sample at 2500.29999 ms, an ordinary fractional clock position just before its seam. CPU elapsed is 999.99999 ms, so the second subject is still in pass 0. The row uses base 2000. Even after adding the stored low parts, the shader rounds the rebased subject time of about -1000.00001 to -1000 in f32 and outputs pass 1. A repeating ramp can likewise jump from the last key to the first while the CPU is still before the seam.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/timing.ts
- size: function
- cause: the compensated clock is rounded to one float before pass classification
- confidence: sure

## Files read

src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/table.ts
src/gpu/weight.ts
<!-- done: 3 findings, files read: 4 -->
