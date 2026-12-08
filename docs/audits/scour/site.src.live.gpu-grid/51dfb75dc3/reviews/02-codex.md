## GPU grids keep drawing through a lost device
- where: site/src/live/gpu-grid.ts:177 (gpuGrid.draw)
- scenario: A GPU demo is running when the browser resets its GPU device → the shared promise is cleared for future callers, but the active grid keeps uploading fallback values and submitting to the lost device. CPU probing therefore cannot restore visible updates to the open demo.
- evidence: read
- severity: medium
- fix: site/src/live/examples/hit-flash.ts, site/src/live/examples/threshold-wipe.ts, site/src/live/examples/blend-modes.ts, site/src/live/examples/number-rules.ts, site/src/live/examples/white-balance.ts, site/src/live/examples/stack-order.ts, site/src/live/examples/light-board.ts
- size: design
- cause: device loss invalidates the cache without notifying active grids
- confidence: sure

## A failed GPU request prevents retries for the rest of the page
- where: site/src/live/gpu-grid.ts:32 (gpuDevice)
- scenario: Adapter or device acquisition fails temporarily while opening a demo → the promise resolves to null and stays cached. Opening another demo after the GPU becomes available still takes the CPU path.
- evidence: read
- severity: low
- fix:
- size: line
- cause: failed acquisition is cached indefinitely
- confidence: sure

## GPU grid setup throws when a canvas already has a different context
- where: site/src/live/gpu-grid.ts:111 (gpuGrid)
- scenario: A caller tries to upgrade a grid already drawn into a 2D canvas → getContext returns null and configure throws. The grid needs to surface the unavailable context so the caller can keep CPU drawing or replace the canvas.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nullable canvas context treated as present
- confidence: sure

## A repeated teardown can unconfigure a successor grid
- where: site/src/live/gpu-grid.ts:223 (gpuGrid.destroy)
- scenario: Destroy a grid, create another grid on the same canvas, then call the first grid's destroy again during outer cleanup → it unconfigures the shared context and the successor's next getCurrentTexture call fails.
- evidence: read
- severity: low
- fix:
- size: function
- cause: teardown is unguarded
- confidence: sure

## A scalar probe corrupts cell offsets in a multi-axis output
- where: site/src/live/gpu-grid.ts:249 (probed)
- scenario: A two-cell probe returns a scalar for one cell and a two-axis value for the other → the scalar is written to out[i], which can overwrite an axis of the preceding cell. Each cell should start at i times the axis count, with absent axes filled with the missing value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: scalar writes ignore cell stride
- confidence: sure

## Handoff uses the first subject's weight and membership for every subject
- where: site/src/live/handoff.ts:15 (handoff)
- scenario: Hand off subjects A and B from a voice that has faded out only A. The first subject reads zero and the helper drops the voice at once for B, which was still fully covered. Reversing the subject order makes the replacement voice contribute to A again.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one subject's effective weight is reused for the full list
- confidence: sure

## Handoff resumes a paused outgoing voice at normal speed
- where: site/src/live/handoff.ts:28 (handoff)
- scenario: Set a looping voice's handle rate to zero and switch scenes. The replacement starts at the held elapsed time but advances during its fade because cue defaults to rate 1. The paused pose should remain held as it fades out.
- evidence: read
- severity: low
- fix:
- size: line
- cause: re-cue preserves position but discards playback rate
- confidence: sure

## Rapid handoffs keep accumulating outgoing voices
- where: site/src/live/handoff.ts:27 (handoff)
- scenario: Press the crossfade switch repeatedly with a frame between presses and each press less than 1200 ms apart. Every still-positive outgoing voice is cloned and given another full fade, and each new choice adds another voice. Even the first scene can still be folded after many fade durations, with growing probe and cue work until the clicks stop or the old weights reach numerical zero.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: every handoff renews every positive contribution's lifetime
- confidence: sure

## Fake clock teardown leaves the fake document timeline installed
- where: site/src/live/test-clock.ts:26 (fakeClock)
- scenario: Install and undo the fake clock before a later test that uses the real document timeline or supplies its own timeline fixture. The getter installed by fakeClock still shadows the original property and now reads real performance.now instead. Undo should restore the previous property descriptor or remove the added own property.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direct property definition has no matching restore
- confidence: sure

## Fake clock teardown removes fixtures it did not create
- where: site/src/live/test-clock.ts:29 (fakeClock)
- scenario: A test creates a shared container before installing fakeClock, then undoes the clock after the demo stops. Undo deletes the container and every other node in the body, including fixtures owned by the caller.
- evidence: read
- severity: low
- fix: site/src/live/guides/status-lights.test.ts, site/src/live/logo.test.ts, site/src/live/examples/threshold-wipe.test.ts, site/src/live/examples/reveal.test.ts, site/src/live/guides/in-order.test.ts, site/src/live/examples/burst.test.ts, site/src/live/examples/glow.test.ts, site/src/live/examples/sequence.test.ts, site/src/live/examples/handoffs.test.ts, site/src/live/guides/frame-loop.test.ts, site/src/live/guides/scrubbing.test.ts
- size: function
- cause: clock undo clears the entire document body
- confidence: sure

## Files read
site/src/live/gpu-grid.ts
site/src/live/handoff.ts
site/src/live/test-clock.ts

<!-- done: 10 findings, files read: 3 -->
