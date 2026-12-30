## Paused replacements discard picks that frame seeks can still restore
- where: site/src/live/examples/preview-picks.ts:44 (keep)
- scenario: Pause Blend modes, pick Multiply, let a frame pass, and pick Screen while still paused. Seek to the frame between those clicks with the transport's documented frame seek. The transport can restore Multiply's mix, but the helper has removed Multiply from its lookup and closed its mix, so the large preview and selected button still show Screen.
- evidence: read
- severity: medium
- fix: site/src/live/examples/preview-picks.test.ts
- size: design
- cause: pick lifetimes keyed by mix time instead of frame or tape position
- confidence: sure

## Changing the selection under a debugger hold discards picks still on the tape
- where: site/src/live/examples/preview-picks.ts:41 (keep)
- scenario: In Threshold wipe, change the map while running, then hold the demo with the debugger and seek to before that change. Click another map while held. The debugger suppresses recording behind the tape end, so the recorded map change is still ahead. The helper nevertheless truncates and closes that future pick as if the click had branched the tape. Seeking forward can restore its mix but cannot restore the map or its selection buttons through the picker.
- evidence: read
- severity: medium
- fix: site/src/live/examples/hit-flash.ts, site/src/live/examples/threshold-wipe.ts, site/src/live/examples/blend-modes.ts
- size: design
- cause: unconditional pruning after a replacement the debugger did not record
- confidence: sure

## Scrubbing can strand a discarded pick for the lifetime of the demo
- where: site/src/live/examples/preview-picks.ts:56 (follow)
- scenario: Pause Blend modes, let a frame pass, and change the selection. Seek to the paused frame before the change, outside a debugger hold, and drag the slider to branch the tape. The discarded pick was made at the same mix time as the branch, so its start is not greater than now. Its end is still Infinity because the slider does not call keep. Resuming past the history window never closes this unreachable mix.
- evidence: read
- severity: low
- fix: site/src/live/examples/preview-picks.test.ts
- size: design
- cause: branch cleanup compares mix times and assumes only keep ends the last pick
- confidence: sure

## Divide and Linear Burn are mislabeled at antialiased crossings
- where: site/src/live/examples/blend-modes.ts:89 (label)
- scenario: Select divide or linearBurn and scrub until the blue disc's antialiased edge crosses both orange bands. Compare mirrored edge pixels near x = 0.8 with a fully covered orange band and a half-covered blue disc. For divide, the blue red channel drives the divide result to white before the half-coverage interpolation. Applying the orange divide after that interpolation yields a different red from applying it first. For linearBurn, the blue layer reaches black before the half-coverage interpolation, and the orange subtraction likewise gives a different red in the two orders. Both crossings differ even though the caption omits the ordered marker.
- evidence: read
- severity: low
- fix:
- size: line
- cause: ordered list ignores partial-coverage compositing
- confidence: sure

## Blend modes skips cleanup when the initial large preview fails to open
- where: site/src/live/examples/blend-modes.ts:359 (start)
- scenario: WebGPU is available, the thumbnail grids have opened, and the large canvas cannot provide a WebGPU context. The initial choose throws from gpuGrid before the cleanup callback is registered. Startup unwinds without destroying the thumbnail buffers and without closing the newly selected mix. The grids and pick should be released by the startup failure path.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cleanup registered after fallible preview creation
- confidence: sure

## Hit flash skips mix cleanup if its first GPU grid fails to open
- where: site/src/live/examples/hit-flash.ts:242 (start)
- scenario: WebGPU device acquisition succeeds but the canvas refuses a WebGPU context. The first pick is stored and its mix is already on the transport when regrid throws. Startup unwinds before picks.close is registered, leaving that mix without explicit teardown.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cleanup registered after fallible preview creation
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/hit-flash.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 6 findings, files read: 4 -->
