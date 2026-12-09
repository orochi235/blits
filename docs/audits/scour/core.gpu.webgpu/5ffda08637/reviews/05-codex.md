## A fresh motion that reaches none of the registered subjects overflows the stack
- where: src/gpu/prepare.ts:107 (prepare)
- scenario: Cue a fresh scalar spring targeted at one named subject, register only a different subject, and fold once the kernel is ready before probing the spring. Numbering skips the registered row because it is outside the voice's reach, so the motion's axis count stays at -1 and the mirror's stride is 0. The runner expects stride 6. Prepare unpacks the patch and returns 'unfit', then dispatch retries with the same reach and reuses the same mirror. The retry recurses until it throws instead of folding the registered subject's rest value.
- evidence: read
- severity: high
- fix: src/gpu/side.ts
- size: function
- cause: stride retry treats an uninitialized motion as a discovered axis mismatch
- confidence: sure

## A fold can commit a due motion retarget before a failed subject upload
- where: src/gpu/prepare.ts:161 (prepare, returned place callback)
- scenario: Fold a spring, schedule a retarget for a later frame, and let the registered fieldsOf callback throw when the due frame is folded, as in the fields-unavailable failure path in test/gpu-readback.test.ts. The placement callback calls Mirror.prepare and advances the live motion before submit calls fieldsOf. The frame throws without dispatching, but the patch's pending change has already been committed. A failed fold should leave that change pending, as prepare already does for rejected stand-ins.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/submit.ts
- size: function
- cause: motion commit precedes fallible host field collection
- confidence: sure

## A stand-in rejected for its table prevents a narrower stand-in from folding
- where: src/gpu/prepare.ts:158 (prepare)
- scenario: Cache an x-only kernel and a kernel that folds x and y, then cue a new shader so the exact kernel is compiling. Give the current frame one role on x and eight distinct roles on y. The wider stand-in prepares a nine-role table and is picked before the role limit is checked, so dispatch returns with both channels unavailable. The cached x-only stand-in would have a one-role table and can fold x. The same early selection can skip a narrower stand-in when only the first candidate's table exceeds the storage binding limit.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: table fit is checked after committing to a stand-in candidate
- confidence: sure

## Checking whether a shader can be hosted reruns its state initializer
- where: src/gpu/hosted.ts:106 (Hosted.setting.keep)
- scenario: A shader's CPU at has already been probed for a subject, and its setting.keep initializer has created the subject's state. When an older GPU kernel tries to host that shader during compilation, setting.keep marks the attempt refused but calls init again. The extra call can repeat initialization with externally visible effects, or throw before the shader reaches its normal CPU fallback. A CPU probe would reuse the kept value, and the stand-in can refuse hosting as soon as keep is called without invoking init.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the unsupported keep implementation runs the initializer before refusal propagates
- confidence: sure

## The documented WebGPU device setup dereferences a nullable adapter
- where: src/gpu/engine.ts:21 (GpuOptions.device)
- scenario: Paste the device setup example into a strict TypeScript browser project with WebGPU types. requestAdapter returns an adapter or null, so the example does not typecheck. In JavaScript on a browser that exposes navigator.gpu but cannot supply an adapter, it throws before device creation. The example should check the adapter before requesting a device.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing adapter availability check in the example
- confidence: sure

## Storage buffer growth can exceed the device's allocation limit
- where: src/gpu/buffers.ts:37 (Buffers.sized)
- scenario: A device exposes a 512 MiB storage binding limit and a 300 MiB maximum buffer allocation. A fold that needs 280 MiB for packed shader tables fits both limits, but sized rounds up to 512 MiB under the binding cap alone. The device rejects the allocation, invalidating the GPU fold. Growth should stay within both limits, with CPU fallback when even the requested bytes exceed the allocation limit.
- evidence: read
- severity: low
- fix: src/gpu/webgpu.ts, src/gpu/side.ts
- size: function
- cause: allocation growth uses the binding limit as its only cap
- confidence: sure

## Unregistering every subject retains the previous hosted rows
- where: src/gpu/hosted.ts:151 (Hosted.place)
- scenario: Fold a newly cued shader through a stand-in over a large registered list, then unregister the list with subjects([]) while keeping the mix open. The side returns before preparation on every subsequent fold with no subjects, and registration does not clear Hosted. Its last per-subject arrays stay strongly referenced even after the hosted voice has ended. Unregistering the list should release those arrays.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: line
- cause: the cached hosted layout is cleared on close but survives subject unregistration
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
<!-- done: 7 findings, files read: 8 -->
