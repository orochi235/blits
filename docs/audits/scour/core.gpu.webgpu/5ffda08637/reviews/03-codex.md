## Stagger fade curves can push the values buffer past the device binding limit
- where: src/gpu/prepare.ts:49 (roomOf)
- scenario: A shader patch binds a table that fills the device's values budget and uses a named stagger with unequal delays and a sampled fade-in ease → admission counts the table but omits the curve later appended by prepare. Regions compacts the live entries without dropping any, then submit binds the oversized buffer. The fold should stay within the binding limit or fall back to the CPU.
- evidence: read
- severity: medium
- fix: src/gpu/timings.ts
- size: function
- cause: fade curve omitted from the values budget
- confidence: sure

## Stand-in preparation builds oversized hosted rows before checking the buffer limit
- where: src/gpu/prepare.ts:106 (prepare)
- scenario: An already warm mix adds a shader patch with a small parameter payload while many subjects are registered, and the full channel layout makes the host runner's rows exceed the binding budget → Hosted.place allocates and evaluates the entire per-subject payload before prepare rejects it. Large cases can exhaust JS memory and throw before another choice is tried. Preparation should reject the stand-in from its known row size before building the payload.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts
- size: function
- cause: capacity checked after materialization
- confidence: sure

## Hosted shader callbacks run for subjects outside the voice's target
- where: src/gpu/hosted.ts:164 (Hosted.values)
- scenario: Register subjects A and B and cue a new unstaggered shader targeting only A. Its JS callback gets a value from a table populated only for A. While the shader compiles, the stand-in calls the callback for B too and can throw while looking up B, even though B's row is masked during the GPU fold. A voice should only evaluate subjects it reaches.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: reach mask applied after callback evaluation
- confidence: sure

## Hosted shader callbacks receive zero weight for contributing subjects
- where: src/gpu/hosted.ts:88 (Hosted.setting)
- scenario: Cue a new shader with WGSL that emits 1 and a JS callback that returns `setting.weight > 0 ? 1 : 0` for an ordinary voice at weight 0.5. Both paths emit 1 when the voice contributes, but during compilation the stand-in supplies weight 0 and the folded contribution drops to 0. The callback should receive the actual per-subject weight.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted setting never receives evaluated weight
- confidence: sure

## The engine documentation promises previous-frame readback on the first read
- where: src/gpu/engine.ts:28 (gpu)
- scenario: Register subjects, allow the kernel to compile, and make the first successful read of a channel. The read can wait on the current fold and return its values, while the engine overview describes the values as coming from the previous frame. The overview should describe the startup exception.
- evidence: read
- severity: low
- fix:
- size: line
- cause: overview omits the first-read exception
- confidence: sure

## Closing a GPU side retains the last hosted frame's row arrays
- where: src/gpu/hosted.ts:84 (Hosted.placed)
- scenario: A host keeps the side returned by `gpuOf`, folds a new shader on a stand-in with a large subject list, and closes the mix before the new kernel takes over. The retained side still holds all of the last hosted frame's row arrays because close never clears that placement. Closing should release these upload arrays with the other frame data.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: hosted placement omitted from teardown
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

<!-- done: 6 findings, files read: 8 -->
