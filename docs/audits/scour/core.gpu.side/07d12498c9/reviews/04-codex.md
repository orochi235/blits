## A fold failure makes read throw before returning its promise
- where: src/gpu/side.ts:216 (GpuSide.read)
- scenario: Use the fields-unavailable callback from the failed-fold test in test/gpu-readback.test.ts, and call read('y') as the first GPU request instead of channel('y'). The exception from the callback escapes refresh synchronously, so a caller using side.read('y').then(...) never receives the promised null result.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unguarded synchronous fold inside read
- confidence: sure

## Several touch frames can make read return a superseded fold
- where: src/gpu/readback.ts:196 (Readback.read)
- scenario: Read y in frame A and let that copy settle. Change a shader field, call mix.touch(), and fold B with channel('y'). The turn clears the request for y because A was already copied. Change the field again, call touch(), fold C with channel('y'), then call read('y'). No copy of B was requested, but the read returns A instead of falling back to C. Both touches start new frames without incrementing the transport sequence, so A passes the sequence check indefinitely.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: transport sequence used as a substitute for fold recency
- confidence: sure

## Twin checks leave staging buffers alive after close
- where: src/gpu/twins.ts:78 (compare)
- scenario: In development, close a mix immediately after its first GPU fold while the twin map is pending, as can happen when unmounting a view while its shared GPU is busy. The comparison buffer is outside the Readback ring and has no close path, so it stays allocated until the map settles and the comparison can still warn after teardown.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: pending twin copies have no teardown hook
- confidence: sure

## A shared output makes the twin check blame the first runner for another runner's mismatch
- where: src/gpu/twins.ts:59 (compare)
- scenario: Cue two shader patches that write y into the same sum channel before its first GPU fold. The first patch agrees across CPU and GPU, while the second returns 1 in JS and 2 in WGSL. The folded totals differ, but the warning is attributed to the first runner. Both are then marked checked, so the second runner is never checked again when it runs alone.
- evidence: read
- severity: low
- fix:
- size: design
- cause: folded output cannot identify individual contributors
- confidence: sure

## The twin check retains a key for every shader ever checked
- where: src/gpu/twins.ts:128 (Twins.after)
- scenario: A long-lived mix in a development shader editor creates a new shaderPatch for each edited shader, folds it, and replaces it on the next edit. Every construction assigns a new runner key, and every completed check adds that key to checked forever. Kernel eviction and releasing the patch do not reclaim these entries.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strong history of checked runner keys
- confidence: sure

## Device loss destroys staged stagger codes despite the loss contract
- where: src/gpu/side.ts:150 (GpuSide.release)
- scenario: Cue a named stagger large enough to stage a codes buffer, as in bench/runs/2026-11-12-gpu-codes-copy.txt, then lose the device. The loss handler calls release(), which calls Timings.close() and destroys the staged codes buffer. The documented loss path releases its references without destroying buffers.
- evidence: read
- severity: low
- fix: src/gpu/timings.ts
- size: function
- cause: timing teardown shares the explicit-close destruction path
- confidence: sure

## Registry listeners see a GPU mix before its side and close handler exist
- where: src/gpu/engine.ts:40 (gpu.create)
- scenario: Use the synchronous close-on-add listener from test/engine/mix/debug/registry.test.ts with a GPU mix. made() emits add before gpu.create installs its close wrapper. The listener closes the stock mix, then gpu.create attaches a live GPU side and installs its hooks on that closed mix. A listener that calls gpuOf(change.entry.mix) during add also gets an exception.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: registration publishes the mix before GPU initialization
- confidence: sure

## Clearing the subjects leaves ready waiting for an obsolete kernel
- where: src/gpu/side.ts:278 (GpuSide.dispatch)
- scenario: Start a fold while the first kernel compilation is pending, then call subjects([], fieldsOf) and channel('y'). The channel correctly becomes unavailable, but ready still returns the pending promise for the previous subject list. A host awaiting readiness after clearing its view still waits for work the current fold cannot use.
- evidence: read
- severity: low
- fix: src/gpu/kernels.ts
- size: function
- cause: empty dispatch leaves the previous kernel request selected
- confidence: sure

## Files read

src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts
<!-- done: 8 findings, files read: 5 -->
