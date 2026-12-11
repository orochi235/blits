## A render failure after playback starts is reported as a startup failure
- where: site/src/live/failure.ts:7 (failDemo)
- scenario: A live demo successfully mounts and draws, then a later frame throws. The frame handler in demo() tears the run down and calls the same reporter as setup. The visitor sees “This demo could not start” even though it started and was playing.
- evidence: read
- severity: low
- fix: site/src/live/demo.ts, site/src/live/gpu-demo.ts
- size: function
- cause: the failure message assumes every report came from setup
- confidence: sure

## Pausing at the start of a later lap can send the scrubber to its end
- where: site/src/live/play.ts:77 (scrubbed)
- scenario: In a scrubbed demo such as threshold-wipe, seek to the beginning of a sweep or let playback reach a positive exact multiple of its period, then pause at that lap boundary. For the positive multiple, the paused slider reports the end even if the previous running reading showed the start. The same reading is also used when switching modes to choose the new sweep's starting elapsed time. Only an explicit drag to the right endpoint should preserve that endpoint.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: endpoint inferred from elapsed and paused state without tracking scrub intent
- confidence: sure

## A GPU demo cannot use its CPU renderer when the canvas refuses a WebGPU context
- where: site/src/live/gpu-demo.ts:43 (gpuDemo)
- scenario: The browser supplies a GPU device but refuses a canvas's WebGPU context. In threshold-wipe, gpuGrid() dereferences the null context during startup. gpuDemo() removes the controls and reports failure, then waits for device loss even though the device itself is healthy. The same demo has a working CPU startup path and could retry on a fresh canvas without WebGPU.
- evidence: read
- severity: medium
- fix: site/src/live/gpu-grid.ts, site/src/live/examples/threshold-wipe.ts
- size: design
- cause: renderer selection treats a device as proof that a canvas can present
- confidence: sure

## WebGPU validation can leave a live grid blank without showing its failure notice
- where: site/src/live/gpu-grid.ts:173 (gpuGrid)
- scenario: Give the grid eight distinct channels on the default device, for example a view combining eight separate light controls. The grid requires nine fragment storage bindings because the bases also occupy one. On a device exposing the default limit of eight, WebGPU produces a validation error and an invalid layout instead of throwing from createBindGroupLayout(). gpuGrid() still returns and draw() continues to submit invalid work, so the existing demo failure handler never shows the visitor what went wrong.
- evidence: read
- severity: low
- fix: site/src/live/gpu-grid.ts
- size: function
- cause: synchronous exception handling misses WebGPU validation errors
- confidence: sure

## Registering cleanup after the demo stops can leave resources running
- where: site/src/live/demo.ts:54 (demo)
- scenario: A demo starts deferred setup while mounted, such as loading an asset before registering a resize listener with the documented d.on() helper. Scroll the demo out of view before the load resolves. The deferred call still installs the window listener and appends its cleanup to an already-drained undo list. Calling the returned stop again exits immediately, so the listener survives the run. d.frame(), d.closes(), and d.stops() have the same cleanup gap.
- evidence: read
- severity: low
- fix: site/src/live/demo.ts
- size: function
- cause: resource registration ignores the stopped state
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/failure.ts
site/src/live/gpu-demo.ts
site/src/live/gpu-grid.ts
site/src/live/play.ts
<!-- done: 5 findings, files read: 5 -->
