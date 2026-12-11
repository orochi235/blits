## Demo registrations made during or after teardown leak
- where: site/src/live/demo.ts:54 (demo)
- scenario: A demo queues asynchronous setup that installs a window listener or starts a frame loop once its renderer is ready. The user scrolls away before setup resolves. The delayed callback can still call d.on or d.frame, installing a live resource and appending its disposer after stop emptied the undo list. Further calls to stop return immediately. The same problem occurs if a registered teardown callback registers a disposer while the undo snapshot is being drained.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registration remains open after the teardown snapshot
- confidence: sure

## A controls-scope failure leaves an active GPU renderer running
- where: site/src/live/gpu-demo.ts:34 (gpuDemo)
- scenario: A GPU demo uses the outer Demo to draw its controls with scope.frame and ready to start a separate renderer. After the renderer starts, a controls-frame error stops the outer scope and replaces the root with a failure notice. The inner frame loop, mixes, and device watcher continue until the host unmounts, even though the renderer's canvas is detached. A later device loss can replace the failure with another run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: renderer and device cleanup only propagate from the inner scope to the outer scope
- confidence: sure

## GPU grid validation failures bypass the demo's failure report
- where: site/src/live/gpu-grid.ts:170 (gpuGrid)
- scenario: A demo adds a WGSL body that fails shader validation, for example by misspelling one of the documented c_<name> accessors. WebGPU reports a validation error and returns invalid objects from shader and pipeline creation instead of throwing. gpuGrid returns a renderer that then submits invalid draws, so the live controls keep treating a blank demo as running. Shader and pipeline initialization failures should reach the demo failure path.
- evidence: read
- severity: medium
- fix: site/src/live/gpu-demo.ts
- size: design
- cause: synchronous return assumes WebGPU validation throws
- confidence: sure

## The failure notice can appear without a screen-reader announcement
- where: site/src/live/failure.ts:6 (failDemo)
- scenario: A screen-reader user starts a live demo and setup fails. failDemo creates a new role=status node, fills its text while detached, and inserts the already-populated node. Screen readers that announce only changes to an established status region may stay silent as the demo and its controls disappear. The failure should update a live region that is already present.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx
- size: design
- cause: initial content inserted with the status region
- confidence: likely

## A paused sweep can show the opposite slider endpoint at a loop boundary
- where: site/src/live/play.ts:77 (scrubbed)
- scenario: A looping sweep reaches the first frame of its next pass exactly at a multiple of the period, and the user pauses it there with the play button. The voice is at phase zero, but the next relabel reports the full period and sends the slider to its maximum. The special case should preserve the right endpoint when the user scrubs there without treating every paused pass start as an end.
- evidence: read
- severity: low
- fix:
- size: function
- cause: endpoint preference inferred from paused rate and elapsed alone
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/failure.ts
site/src/live/gpu-demo.ts
site/src/live/gpu-grid.ts
site/src/live/play.ts

<!-- done: 5 findings, files read: 5 -->
