## Successful WebGPU recovery leaves the live stage marked failed
- where: site/src/live/gpu-demo.ts:39 (gpuDemo)
- scenario: A device is acquired but the renderer fails to start, so the inner demo sets data-failed and Live hides its Pause control and drops its spacebar handler. If that device is subsequently lost and the fresh device or CPU renderer starts successfully, gpuDemo removes the failure marker and remounts inside the same Live effect. Its observer only handles setting the marker, so the recovered demo still has no stage Pause control or spacebar handler.
- evidence: read
- severity: medium
- fix: site/src/components/Live.tsx
- size: line
- cause: the failure observer does not clear React state when recovery removes the marker
- confidence: sure

## A refused WebGPU canvas aborts demos that have a CPU renderer
- where: site/src/live/gpu-grid.ts:112 (gpuGrid)
- scenario: A browser supplies a WebGPU device but refuses a canvas context. In white-balance, for example, gpuGrid casts the null context and throws at configure. The wrapper replaces the stage with a TypeError message, although the demo has a CPU renderer it could start on fresh canvases. A canvas refusal need not lose the device, so the device-loss retry does not help.
- evidence: read
- severity: medium
- fix: site/src/live/gpu-demo.ts
- size: design
- cause: device acquisition is treated as sufficient to select the GPU renderer
- confidence: sure

## layStack's documented channel name fails for an aliased channel
- where: site/src/live/gpu-grid.ts:281 (layStack)
- scenario: Stack-order's comparison grid has two ordered channels named c, with aliases l and r. Passing c to layStack for either channel, as its channel-name documentation directs, emits c_c calls, while gpuGrid declares only c_l and c_r. The shader then fails to compile. Stack-order currently works by passing the alias.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the helper documents the source name but requires the shader alias
- confidence: sure

## A delayed ready call can start a GPU demo after its stage stops
- where: site/src/live/gpu-demo.ts:30 (gpuDemo)
- scenario: A setup waits for an asset before calling ready, for example before creating a renderer that needs a decoded image. If the user scrolls the stage out of view or presses Run again before the asset resolves, Live calls stop. When the old setup later calls ready, it creates a new mounted flag and registers its invalidation on the already stopped scope. The continuation starts the old renderer even though the stage has stopped or now belongs to a new run. Its loop, mixes and loss watcher can outlive the old run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mount liveness is initialized inside ready, after the scope may already have stopped
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/failure.ts
site/src/live/gpu-demo.ts
site/src/live/gpu-grid.ts
site/src/live/play.ts

<!-- done: 4 findings, files read: 5 -->
