## Shader stand-ins always give their CPU callback a zero sampling gap
- where: src/gpu/hosted.ts:182 (Hosted.values)
- scenario: Keep a compiled kernel, then cue a new shader while reduced motion is active. Its WGSL can give a constant value for this mode and its JS callback can select the same value by testing `setting.dt === Infinity`, the documented reduced-motion gap. A normal CPU sample takes that branch, but the stand-in always supplies zero and takes the other branch until compilation finishes.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts, src/gpu/reads.ts
- size: design
- cause: hosted sampling never populates the per-subject gap
- confidence: sure

## A device's buffer allocation ceiling is ignored
- where: src/gpu/buffers.ts:37 (Buffers.sized)
- scenario: On an adapter supporting larger buffers, request a device with a 512 MiB storage binding limit and leave its buffer allocation limit at the 256 MiB default. A 300 MiB shader lookup table passes the storage budget check, but the engine attempts to allocate a 512 MiB buffer and publishes a channel from an invalid submission. The frame should stay on the CPU.
- evidence: read
- severity: low
- fix: src/gpu/webgpu.ts, src/gpu/side.ts
- size: function
- cause: allocation growth uses the binding ceiling alone
- confidence: sure

## A staggered incoming motion commits changes beyond its frozen first frame
- where: src/gpu/prepare.ts:98 (prepare)
- scenario: Blend from a 100 ms enter part into a spring with a 40 ms arc blend. Give two named subjects delays of 0 and -50 ms and schedule a retarget for the second subject at voice time 25. At mix time 90, the incoming spring is visible at positive weight but still pending. The CPU and the shader show its first frame at voice time 0. The mirror instead advances the second subject to voice time 50 and commits its retarget early, changing the shared motion state while the voice is still frozen.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: function
- cause: staggered mirror preparation uses raw time while the voice holds its first frame
- confidence: sure

## Closing after an interrupted shared-motion fold leaves a motion listener attached
- where: src/gpu/mirrors.ts:130 (Mirrors.clear)
- scenario: Cue one tween patch twice on a mix, with a per-subject duration callback that succeeds initially and throws when a scheduled retarget starts. During preparation the second mirror replaces the first in the cleanup map. During commit the first mirror takes the watch back, then the duration callback throws before the second mirror can take it again. If the host catches the error and closes the mix, cleanup detaches only the second mirror. The retained patch still watches the first mirror and retains its registered subjects.
- evidence: read
- severity: low
- fix: src/gpu/prepare.ts
- size: function
- cause: a mirror removed from cleanup tracking can reacquire the watch during commit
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

<!-- done: 4 findings, files read: 8 -->
