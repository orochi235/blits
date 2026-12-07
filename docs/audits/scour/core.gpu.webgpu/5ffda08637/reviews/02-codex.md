## Stand-in evaluates a shader patch for subjects it does not reach
- where: src/gpu/hosted.ts:164 (Hosted.values)
- scenario: Register two subjects and cue a new shader only for the first, with no stagger, while an existing kernel can stand in. If the JS implementation looks up data supplied only for the targeted subject, the stand-in calls it on the second subject and can throw from channel(). A CPU contribution skips unreached subjects before calling the patch, and the native shader path uses the reach mask.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted evaluation ignores the reach mask
- confidence: sure

## Stand-in calls shader patches whose effective weight is zero
- where: src/gpu/hosted.ts:165 (Hosted.values)
- scenario: Cue a new shader with a per-subject weight signal that is zero for one registered subject. Its JS callback can encounter that subject even when the ordinary CPU fold and the compiled kernel would skip the callback. For example, a callback that reads data available only on nonzero-weight subjects can throw while the new kernel compiles.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted evaluation runs before applying subject weights
- confidence: sure

## A values buffer can exceed the binding limit after placement compacts it
- where: src/gpu/prepare.ts:122 (prepare)
- scenario: Fill the values budget with shader parameters or tables, then add a staggered voice with a non-linear fade curve. Admission counts the packed patch values but omits the separate fade curve entry. Regions.frame compacts the entries but cannot make their total smaller, so submit binds an oversized storage buffer and WebGPU rejects the fold. A stand-in mask wider than the original packed shader values can also push the same placement over the limit.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: admission omits entries added by placement
- confidence: sure

## Touching a subject leaves the GPU using stale field values
- where: src/gpu/buffers.ts:51 (Buffers.subjects)
- scenario: Register objects whose x field is read by both a shader and its JS implementation, then update one object's x in place and call mix.touch(subject). The CPU probe sees the new x. The GPU triggers another dispatch but skips fieldsOf because the registered list and field names are the same, so it still folds with the old x.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/submit.ts
- size: design
- cause: subject upload cache ignores input invalidation
- confidence: sure

## Clearing the mirrors retains the old subject list
- where: src/gpu/mirrors.ts:121 (Mirrors.clear)
- scenario: Fold a motion over a large list, then clear the registration with subjects([], fieldsOf). Mirrors.clear removes all watches and placements but retains the old list in Mirrors.list. With no subsequent motion fold, the long-lived side keeps every subject from the old registration alive.
- evidence: read
- severity: medium
- size: line
- cause: clear leaves the list identity cached
- confidence: sure

## Stand-in allocates and evaluates a frame before rejecting its oversized subject data
- where: src/gpu/prepare.ts:106 (prepare)
- scenario: With a large registered list and a kit containing many GPU channels, cue a new shader while an old kernel is ready. A hosted voice allocates one row for every subject with slots for all of the kit's GPU channels, even if it writes just one. Multiple hosted voices can allocate hundreds of megabytes and run all their JS callbacks before the binding limit makes prepare discard those rows. The size is known before the allocation, so a frame beyond that limit can be declined before it causes an allocation failure or stalls the frame.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts
- size: function
- cause: hosted byte budget checked after materializing rows
- confidence: sure

## Closing a GPU mix makes its documented side lookup throw
- where: src/gpu/engine.ts:45 (gpu)
- scenario: A caller closes a GPU mix while a frame callback still holds the mix and uses gpuOf(m).read(name). A previously retrieved side resolves the read to null after close, but looking up the side on the same GPU-created mix now throws synchronously. The gpuOf contract says it returns the side for a mix this engine made, and the read contract specifies null after close.
- evidence: read
- severity: low
- size: line
- cause: close deletes the mix's GPU side association
- confidence: sure

## Hosted shader callbacks receive zero weight even when they contribute
- where: src/gpu/hosted.ts:156 (Hosted.values)
- scenario: Cue a new shader with a fixed weight of 0.5 whose WGSL returns a value scaled by a matching shader parameter and whose equivalent JS implementation scales by setting.weight. The ordinary probe supplies 0.5, and the compiled kernel uses the parameter. On the stand-in frame the JS callback reads 0 because Hosted never populates setting.weight, so the contribution disappears until compilation finishes.
- evidence: read
- severity: low
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted setting leaves effective weight at its initial value
- confidence: sure

## Closing a side retains its last hosted frame's subject data
- where: src/gpu/hosted.ts:84 (Hosted)
- scenario: Fold a large shader stand-in frame and close the mix while holding a GPU side reference for reads already in flight. The side releases its buffers and other layouts, but the hosted layout still holds all its per-voice Float32Arrays. They stay live for as long as the closed side does, even though it cannot submit them again.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: hosted layout has no teardown reset
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/engine.ts
src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts
src/gpu/submit.ts
src/gpu/webgpu.ts

<!-- done: 9 findings, files read: 8 -->
