## The stand-in cannot fold a shader whose JS callback returns a folded color pose
- where: src/gpu/hosted.ts:185 (Hosted.values)
- scenario: Use an existing five-number ink pose as a layer on a `color(overlay())` channel. A shader patch can return that pose from its JS callback and emit the equivalent four-component OKLab layer in WGSL. The CPU channel accepts the ink pose and converts it to a layer, and the compiled shader can fold the layer. While the shader compiles, the stand-in rejects the five-number pose because its input slot has width four, leaving the channel unavailable.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hosted packing skips the channel's color contribution conversion
- confidence: sure

## A CPU fallback after a backward seek loses the GPU clock for an existing subject record
- where: src/gpu/reads.ts:172 (Reads.back)
- scenario: With lanes disabled and history enabled, probe a looping shader voice on the CPU at 20 ms, then fold it on the GPU at 40, 60 and 100 ms. Seek back to 75 ms and probe the subject directly. The GPU clock still counts from 60 ms, but the seek marks its probe time NaN. The existing CPU record's contribution path checks `sample.probed <= now` and discards the entire clock. The signal or patch uses the old CPU origin instead of getting a 15 ms gap. A newly created CPU record accepts this same GPU clock through the different check in `held.ts`.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: the CPU handoff discards the step origin when a seek invalidates the probe time
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/reads.ts
src/gpu/weight.ts

<!-- done: 2 findings, files read: 4 -->
