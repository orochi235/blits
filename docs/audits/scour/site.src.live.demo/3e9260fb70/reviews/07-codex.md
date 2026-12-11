## An asynchronous demo setup can fail without stopping the demo
- where: site/src/live/demo.ts:99 (demo)
- scenario: A type-compatible async setup registers a window listener, awaits an asset load, and the load rejects → the returned promise is discarded, so the error bypasses the failure notice and the listener stays active until a separate stop. A failed setup should unwind its registrations and display the error.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: setup promise discarded
- confidence: sure

## Registrations made after a demo stops escape teardown
- where: site/src/live/demo.ts:54 (demo)
- scenario: Setup starts loading an asset and registers a window listener in its completion callback. The user scrolls away before loading finishes → stop drains the undo list, then the completion callback attaches the listener to window and records an undo that no subsequent stop will run. The stopped demo should leave no listener attached.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registrations accepted after stop
- confidence: sure

## WebGPU validation failures can leave a blank demo marked as running
- where: site/src/live/gpu-grid.ts:183 (gpuGrid)
- scenario: A grid body calls a misspelled channel helper in its WGSL. WebGPU reports shader and pipeline validation errors and gives back invalid objects, so startup completes and draws submit invalid commands without throwing into the demo failure handler. The rendering failure should surface through the demo's failure notice and teardown.
- evidence: read
- severity: medium
- fix: site/src/live/gpu-demo.ts
- size: design
- cause: WebGPU validation treated as synchronous exceptions
- confidence: sure

## Playing from a restored pause can pick up a speed from the future
- where: site/src/live/play.ts:28 (toggle)
- scenario: A demo uses playPause with a history-backed transport and changes its speed through the transport's rate property. Run at 0.5×, pause with the button, resume, and set the rate to 2×. Seek to a recorded frame in the first pause and press Play → the transport is paused again, but the button resumes at 2× because a paused frame never restores the saved speed. Play should resume at the speed that preceded the restored pause.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts, site/src/live/examples/blend-modes.ts, site/src/live/examples/number-rules.ts, site/src/live/examples/stack-order.ts, site/src/live/examples/white-balance.ts, site/src/live/examples/light-board.ts
- size: design
- cause: resume speed stored outside reversible playback state
- confidence: sure

## A live rendering failure is announced as a startup failure
- where: site/src/live/failure.ts:7 (failDemo)
- scenario: A demo draws successfully and later throws from a frame callback → demo tears down the running session and failDemo announces that it could not start. The status should describe the runtime failure when the demo has already started.
- evidence: read
- severity: low
- fix: site/src/live/demo.ts, site/src/live/gpu-demo.ts
- size: function
- cause: startup message reused for frame failures
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/failure.ts
site/src/live/gpu-demo.ts
site/src/live/gpu-grid.ts
site/src/live/play.ts

<!-- done: 5 findings, files read: 5 -->
