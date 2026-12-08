## A device loss leaves every already mounted GPU grid drawing through a lost device
- where: site/src/live/gpu-grid.ts:179 (gpuGrid.draw)
- scenario: The browser loses its WebGPU device while Light Board is open. The mix's GPU side stops returning buffers and the grid probes the CPU, but it still uploads and renders through the lost device and configured canvas. The demo cannot display the CPU results or recover its drawing surface without remounting.
- evidence: read
- severity: medium
- fix: site/src/live/examples/light-board.ts, other gpuGrid callers if recovery requires replacing the canvas
- size: design
- cause: device loss invalidates the acquisition cache but leaves existing grids bound to the device
- confidence: sure

## A transient device acquisition failure disables GPU for the rest of the page
- where: site/src/live/gpu-grid.ts:33 (gpuDevice)
- scenario: The first demo calls requestDevice while the browser cannot supply a device and the promise rejects. Every later demo on that page gets the same cached null even after the browser can supply a device again.
- evidence: read
- severity: low
- fix:
- size: line
- cause: failed acquisition stays cached indefinitely
- confidence: sure

## A channel name containing a hyphen creates an invalid shader
- where: site/src/live/gpu-grid.ts:130 (gpuGrid)
- scenario: A grid requests the mix channel named key-light and relies on the documented default alias. The grid emits declarations such as fn c_key-light, so WebGPU rejects the shader and the grid does not draw.
- evidence: read
- severity: low
- fix:
- size: function
- cause: arbitrary channel names interpolated into WGSL identifiers
- confidence: sure

## Undoing the fake clock leaves a mocked document timeline installed
- where: site/src/live/test-clock.ts:26 (fakeClock)
- scenario: A demo test calls undo and a later test reads document.timeline. It gets the helper's fabricated object reading performance.now, even when the original timeline was absent or had other behavior. The change survives vi.restoreAllMocks because it was installed with Object.defineProperty.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the original timeline descriptor is never restored
- confidence: sure

## Grid setup throws when the canvas already has a 2D context
- where: site/src/live/gpu-grid.ts:111 (gpuGrid)
- scenario: A caller tries to upgrade a canvas that has already drawn a CPU preview. The browser returns null from getContext('webgpu') because the canvas owns a 2D context, and setup throws when dereferencing null. The caller needs a controlled setup failure to keep its working CPU preview or replace the canvas.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the context cast erases the nullable result
- confidence: sure

## A handoff applies the first subject's outgoing weight to every subject
- where: site/src/live/handoff.ts:19 (handoff)
- scenario: An outgoing scene covers two subjects and has finished fading off the first via Handle.fade({ subject: first, over: 0 }). The second still sees the scene at full weight. Handoff samples only the first, discards the outgoing contribution everywhere, and cues the new scene without a fade, so the second jumps straight to the new scene. Reversing the subject order can instead make the removed contribution reappear during the fade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one subject's effective weight stands in for the whole scene
- confidence: sure

## The outgoing motion changes playback speed during a handoff
- where: site/src/live/handoff.ts:28 (handoff)
- scenario: A caller freezes a looping outgoing voice by setting its handle rate to zero and then switches scenes. The helper resumes the outgoing patch at the captured elapsed time but with the default rate of one, so the previously frozen motion advances throughout the crossfade.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the replacement copies elapsed time but drops the outgoing rate
- confidence: sure

## Undoing a fake clock removes unrelated body fixtures
- where: site/src/live/test-clock.ts:29 (fakeClock)
- scenario: A test installs a shared body fixture before starting a demo, then stops the demo and undoes the clock. The helper empties the entire body, including the existing fixture, even though undoing the clock should preserve it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: clock cleanup clears the entire document body
- confidence: sure

## Files read

site/src/live/gpu-grid.ts
site/src/live/handoff.ts
site/src/live/test-clock.ts

<!-- done: 8 findings, files read: 3 -->
