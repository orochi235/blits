## A running demo reports that it could not start when a later frame fails
- where: site/src/live/failure.ts:7 (failDemo)
- scenario: A demo mounts and draws successfully, then its frame callback throws while redrawing after a control change. demo's frame wrapper tears it down and announces “This demo could not start,” even though startup succeeded. The notice should describe a runtime failure.
- evidence: read
- severity: low
- fix:
- size: line
- cause: startup-only wording shared with frame failures
- confidence: sure

## A control-scope failure leaves its GPU renderer running
- where: site/src/live/gpu-demo.ts:34 (gpuDemo)
- scenario: A gpuDemo setup uses Demo.frame to update loading controls and calls ready to start a renderer with its own frame loop. If the controls' frame throws after device startup, the control scope stops and replaces the root with a status message. The renderer still schedules frames against detached elements and keeps its mix and GPU allocations until unmount or device loss. The draw-scope failure path already tears down both scopes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: failure cleanup only propagates from draw scope to control scope
- confidence: sure

## Dragging the threshold-wipe slider while the outer demo is paused leaves the picture stale
- where: site/src/live/play.ts:65 (scrubbed)
- scenario: Use the enclosing Live pause control while threshold-wipe is running, then drag its Sweep slider. scrubbed seeks the sweep handle and moves the thumb, but threshold-wipe supplies no changed callback. Its held loop draws no frames and its transport seek listener does not run for a voice seek, so the picture stays at the old position until the outer demo resumes. Scrubbing should repaint the selected pose while held.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts
- size: function
- cause: slider repaint depends on a running frame loop when changed is omitted
- confidence: sure

## Unmounting during renderer setup misses the renderer's cleanup
- where: site/src/live/gpu-demo.ts:48 (gpuDemo)
- scenario: A caller mounts a gpuDemo and its ready callback's renderer setup calls a host hook that synchronously closes the demo (for example, closing a preview when renderer setup reports that the preview has been superseded). The mount's stop function still holds the no-op stopDraw because demo is inside setup. When setup returns, stopDraw is assigned after the unmount, leaving registered frames and resources alive. A stopped mount should immediately dispose of a renderer that finishes setup afterward.
- evidence: read
- severity: low
- fix:
- size: function
- cause: renderer disposer is published only after invoking user setup
- confidence: sure

## WebGPU shader validation can leave a demo running with a blank canvas and no failure status
- where: site/src/live/gpu-grid.ts:170 (gpuGrid)
- scenario: A grid author edits the documented WGSL body and leaves a renamed channel accessor in it, such as c4_tint(i) after assigning the channel the alias left. Native WebGPU reports shader and pipeline validation errors through the device and returns invalid objects. gpuGrid returns normally and draw keeps trying to submit invalid passes, so gpuDemo's failure handler never replaces the canvas with the error message. The grid should surface shader or pipeline validation failures to its demo.
- evidence: read
- severity: medium
- fix: site/src/live/gpu-demo.ts
- size: design
- cause: render pipeline creation assumes validation errors throw synchronously
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/failure.ts
site/src/live/gpu-demo.ts
site/src/live/gpu-grid.ts
site/src/live/play.ts

<!-- done: 5 findings, files read: 5 -->
