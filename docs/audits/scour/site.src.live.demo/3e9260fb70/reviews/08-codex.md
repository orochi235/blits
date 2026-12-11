## A drawing failure is announced as a startup failure
- where: site/src/live/failure.ts:7 (failDemo)
- scenario: A live demo mounts and draws successfully, then a later frame throws. The frame catch in demo removes the running demo and the status says it could not start. The notice should describe a failure that can occur during playback as well as startup.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shared failure message assumes startup
- confidence: sure

## A demo scope can acquire resources after its teardown has run
- where: site/src/live/demo.ts:54 (demo)
- scenario: A setup keeps its Demo scope for an asynchronous continuation, as GPU startup does with a readiness callback. The host scrolls the demo out of view before the continuation runs. If the continuation uses the scope to register a window listener or call frame, the resource starts after stop drained undo. Calling the returned stop again leaves it running because stopped is already true.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registration methods accept work after the scope is stopped
- confidence: sure

## A GPU grid can stay blank after a device-side rendering error
- where: site/src/live/gpu-grid.ts:183 (gpuGrid)
- scenario: A browser grants a WebGPU device and canvas context, then runs out of GPU memory while creating a grid's buffers or pipeline. WebGPU reports that failure through its error mechanism and can return invalid resource objects, so gpuGrid still returns a Grid and draw keeps submitting invalid work. The JavaScript catch in demo never receives the error, and gpuDemo only retries on device loss. The demo remains mounted with a blank or frozen canvas and without the failure status.
- evidence: read
- severity: medium
- fix: site/src/live/gpu-demo.ts
- size: design
- cause: GPU initialization assumes resource failures throw synchronously
- confidence: sure

## Repeated immediate device loss can keep remounting a demo indefinitely
- where: site/src/live/gpu-demo.ts:43 (gpuDemo)
- scenario: The browser keeps returning devices but loses each one immediately, such as during a persistent GPU reset. Each lost promise clears the shared device in gpu-grid.ts, and the registered watcher tears down the demo, mounts it again, and requests another device. The CPU path runs only if a request returns null, so the controls and canvases can be repeatedly destroyed without reaching a working renderer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: device loss retries have no fallback condition
- confidence: likely

## Play can resume at an obsolete speed after rate changes between draws
- where: site/src/live/play.ts:40 (toggle)
- scenario: A running demo has last drawn at 1×. The host changes the clock rate to 0.5× and pauses it before the next relabel, for example while the outer Live control has stopped the frame loop. On the next relabel the clock is already at 0, so speed stays at 1. The demo's Play button then resumes at 1× instead of the 0.5× running speed before the pause.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the previous running speed is inferred from frame samples
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/failure.ts
site/src/live/gpu-demo.ts
site/src/live/gpu-grid.ts
site/src/live/play.ts

<!-- done: 5 findings, files read: 5 -->
