## A first-frame draw failure leaves the demo mounted with no frame loop
- where: site/src/live/demo.ts:54 (demo)
- scenario: With the CPU renderer selected, a browser that cannot allocate a 2D context for a white-balance canvas returns null. White-balance registers its frame successfully and first uses the context in putImageData during that frame. The exception escapes demo's setup catch, the loop never requests its next frame, and the controls and registered mix stay mounted with no error notice. The failed startup should release those resources and report the error.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts, site/src/live/examples/white-balance.ts
- size: function
- cause: failure handling ends before the initial render
- confidence: sure

## A loss-triggered restart can leave the stage in its failed state after recovery
- where: site/src/live/gpu-demo.ts:41 (gpuDemo)
- scenario: A WebGPU device is acquired, but threshold-wipe's canvas context is refused, so the inner demo reports a failure. If that device is later lost and a replacement can draw, gpuDemo clears the failure and remounts under the same Live effect. Live's observer only sets failedFile when data-failed is present, so the recovered stage keeps its Pause/Play control and keyboard shortcut disabled until a manual restart or a visibility remount.
- evidence: read
- severity: medium
- fix: site/src/components/Live.tsx
- size: line
- cause: stage observer ignores failure removal on automatic remount
- confidence: sure

## Deferred renderer startup failure leaves the outer demo scope active
- where: site/src/live/gpu-demo.ts:44 (gpuDemo)
- scenario: In threshold-wipe on a browser that supplies a device but refuses a WebGPU canvas context, gpuGrid throws while start is running. The inner demo replaces the stage with a failure notice, but the outer scope keeps its map and mode listeners on the detached buttons and retains the detached controls until the user scrolls away, retries, or the device is lost. A failed mount should release both setup scopes while keeping the notice visible.
- evidence: read
- severity: low
- fix: site/src/live/demo.ts
- size: function
- cause: asynchronous setup failure unwinds only the renderer scope
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/failure.ts
site/src/live/gpu-demo.ts
site/src/live/gpu-grid.ts
site/src/live/play.ts
<!-- done: 3 findings, files read: 5 -->
