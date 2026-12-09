## Relisting while the GPU falls behind bypasses the staging buffer limit
- where: src/gpu/readback.ts:202 (Readback.read)
- scenario: In a frame loop that re-registers a changing visible subject list and requests a read without blocking rendering, three outstanding maps fill the ring. Each subsequent subjects() clears the held copy, so each read allocates another dedicated staging buffer and queues another map. The GPU backlog can grow with every frame instead of applying the documented backpressure.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: the no-held-copy fallback bypasses the ring on every relist
- confidence: sure

## The twin check blames the first fresh runner when several write one channel
- where: src/gpu/twins.ts:59 (compare)
- scenario: Cue two shader patches on a sum channel. The first returns 1 in both JS and WGSL. The second returns 2 in JS and 3 in WGSL. The check compares the channel totals, assigns the warning to the first runner, and marks both runners checked. It should report the channel-level discrepancy without assigning it to a runner it has not isolated.
- evidence: read
- severity: low
- fix:
- size: function
- cause: aggregate output attributed to the first matching runner
- confidence: sure

## Refusing close inside a read still destroys the GPU half of the mix
- where: src/gpu/engine.ts:43 (gpu.create close wrapper)
- scenario: A patch callback calls m.close() during a CPU probe of a GPU-backed mix. The wrapper deletes the side from gpuOf, destroys its buffers and removes its hooks before Mixer.close invokes refuseInRead and throws. After catching the refusal the caller still has a live mix, but gpuOf throws and the retained side can no longer fold. The refused mutation should leave the GPU side usable.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: GPU teardown precedes the mix's read guard
- confidence: sure

## A field callback that throws makes read throw before it returns a promise
- where: src/gpu/side.ts:216 (GpuSide.read)
- scenario: Use the temporarily failing fieldsOf callback exercised by the failed-fold retry test in test/gpu-readback.test.ts, and request read('y') instead of channel('y'). refresh rethrows the callback error synchronously, so even side.read('y').catch(...) cannot handle it. The documented read contract says it returns a promise and resolves null when the channel is unavailable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the synchronous refresh runs outside the read's promise
- confidence: sure

## The development twin cache retains every distinct shader ever folded
- where: src/gpu/twins.ts:100 (Twins)
- scenario: Keep a development mix alive across repeated shader edits, cueing a newly constructed shaderPatch and dropping its predecessor each time. Each constructor gets a fresh shader key, and every successful twin check adds it permanently to checked. Even after obsolete kernels age out of the eight-entry cache, the twin cache continues growing with historical shaders.
- evidence: read
- severity: low
- fix:
- size: function
- cause: permanent strong set of per-shader keys
- confidence: sure

## A runner can pass the twin check before it contributes any values
- where: src/gpu/twins.ts:126 (Twins.after)
- scenario: Cue a shader patch whose two implementations disagree and give it a level signal initially set to zero. The function-valued weight keeps the runner eligible, but the first fold compares only matching channel rest values. Once level.set(1) exposes the disagreement, checked suppresses every later comparison of that runner.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: design
- cause: successful mapping marks runners checked without evidence they contributed
- confidence: sure

## Closing a side leaves its twin staging buffers and checks active
- where: src/gpu/side.ts:132 (GpuSide.close)
- scenario: In development, close a mix immediately after its first successful fold, while the twin staging buffer is still mapping. close destroys the readback and fold buffers but leaves the twin buffer alive until the GPU settles its map. If the check finds a mismatch, it can still warn after close. Closing the side should cancel its outstanding diagnostics and destroy their buffers too.
- evidence: read
- severity: low
- fix: src/gpu/twins.ts
- size: function
- cause: twin maps have no teardown path
- confidence: sure

## Files read

src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts

<!-- done: 7 findings, files read: 5 -->
