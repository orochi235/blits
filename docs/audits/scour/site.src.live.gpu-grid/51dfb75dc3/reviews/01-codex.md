## Fake clock leaves the document timeline overridden after undo
- where: site/src/live/test-clock.ts:18 (fakeClock)
- scenario: A test installs the clock and calls its undo, then a later test reads document.timeline → it still sees the helper's synthetic object rather than the original property, even though performance and the focus spy have been restored.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: manually defined property is outside Vitest mock restoration
- confidence: sure

## A mounted GPU grid keeps rendering through the lost device
- where: site/src/live/gpu-grid.ts:176 (gpuGrid.draw)
- scenario: WebGPU loses its shared device while the light-board or hit-flash demo is open → the GPU side returns null for all channels and the grid probes the CPU, but still uploads and submits to the lost device. The mounted canvas stops updating. Clearing the shared promise helps only a later acquisition.
- evidence: read
- severity: medium
- fix: site/src/live/examples/blend-modes.ts, site/src/live/examples/hit-flash.ts, site/src/live/examples/light-board.ts, site/src/live/examples/number-rules.ts, site/src/live/examples/stack-order.ts, site/src/live/examples/threshold-wipe.ts, site/src/live/examples/white-balance.ts
- size: design
- cause: channel fallback shares the failed rendering device
- confidence: sure

## A failed device request disables WebGPU for subsequent demos on the page
- where: site/src/live/gpu-grid.ts:33 (gpuDevice)
- scenario: An adapter or device request fails transiently and a later demo opens after the GPU is available again → the caller gets the first request's cached null and never tries the adapter again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: failed acquisitions stay cached permanently
- confidence: sure

## A scalar probe writes into the wrong cell when the output reserves multiple axes
- where: site/src/live/gpu-grid.ts:249 (probed)
- scenario: A two-cell fill requests two axes per cell and the probe returns scalar values 7 and 9 → it writes [7, 9, 0, 0], putting both values in the first cell. The cells should get [7, 0, 9, 0] with the default missing value, including when the buffer previously held vector values.
- evidence: read
- severity: low
- fix:
- size: line
- cause: scalar branch bypasses the cell stride and missing-axis fill
- confidence: sure

## Handoff copies the first subject's effective weight to every subject
- where: site/src/live/handoff.ts:15 (handoff)
- scenario: An outgoing scene has a subject-dependent weight of 0 for the first subject and 1 for the second → the helper discards it completely and starts the incoming scene at full weight, so the second subject jumps instead of fading. With the weights reversed, the outgoing scene also appears on the previously unaffected subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a single subject's contribution stands in for the entire subject list
- confidence: sure

## Handoff resets the outgoing voice's playback rate
- where: site/src/live/handoff.ts:28 (handoff)
- scenario: An outgoing loop is frozen with handle.rate = 0 or plays at half speed when a handoff starts → its replacement takes the current elapsed position but advances from it at the default rate during the fade. The outgoing motion should continue with its current playback behavior.
- evidence: read
- severity: low
- fix:
- size: function
- cause: recreation snapshots position without playback rate
- confidence: sure

## An invalid handoff duration can silence the outgoing scene before throwing
- where: site/src/live/handoff.ts:22 (handoff)
- scenario: Pass a negative duration while an outgoing scene is visible → the helper first silences and fades the original voice out at zero duration, then cues a replacement and throws when it tries to fade that replacement with the negative duration. The mix has already changed and can retain the replacement indefinitely instead of rejecting the transition before mutation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: duration validation occurs after mutating the mix
- confidence: sure

## Re-cuing an outgoing scene moves it above intervening layers
- where: site/src/live/handoff.ts:27 (handoff)
- scenario: Cue a scene into an ordered color stack, then cue an independent overlay on the same subjects. Hand off the first scene while leaving the overlay alone → its outgoing copy is appended after the overlay and immediately composites on top of it, even at the start of the fade when the incoming scene has zero weight.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: outgoing contributions are recreated at the end of the cue order
- confidence: sure

## An outgoing stateful patch loses its accumulated state at handoff
- where: site/src/live/handoff.ts:28 (handoff)
- scenario: An outgoing patch accumulates pointer-driven state in its subject record and a switch starts while that state is visible → the helper retires or silences the old voice and cues a new voice at the same elapsed time. The new record cannot recover the accumulated input-dependent state from time alone, so the visible outgoing result can jump when its fade starts.
- evidence: read
- severity: low
- fix:
- size: design
- cause: recreating the voice discards its subject records
- confidence: sure

## GPU grid construction throws when the canvas cannot supply a WebGPU context
- where: site/src/live/gpu-grid.ts:105 (gpuGrid)
- scenario: A caller supplies a canvas that already has a 2D context, such as a live view switching from CPU to GPU → getContext('webgpu') returns null and the cast lets configure dereference it. The caller receives an incidental TypeError instead of being able to handle an unavailable rendering context.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unchecked nullable canvas context
- confidence: sure

## Files read

site/src/live/gpu-grid.ts
site/src/live/handoff.ts
site/src/live/test-clock.ts

<!-- done: 9 findings, files read: 3 -->
