## The Three.js draw loop makes recorded hover edits
- where: site/src/live/guides/three.ts:247 (redraw callback)
- scenario: Leave the pointer still at the edge of a mesh while the mesh bobs. The draw callback raycasts after rendering and cues, fades, or rises voices whenever the moving mesh crosses the pointer. An idle pointer thus produces recorded host edits from a frame callback, contrary to the repository rule that a demo frame only syncs, probes, and draws.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: per-frame hit testing writes hover voices from the render path
- confidence: sure

## Recorded pointer leave can lower a React card that is still hovered
- where: site/src/live/guides/react-stage.tsx:178 (Card pointer handlers)
- scenario: Hover Channel, leave it, then use the debug panel to rewind to the fully raised pose before the recorded leave. Put the pointer back on Channel while held. Pointer enter sees the restored live raise and leaves the recording intact. Release the hold and keep the pointer still. The recorded leave fades the raise, but no new pointer enter fires when playback catches up, so the card stays lowered under the pointer until it exits and enters again.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: hover reconciles on input only and cannot restore a missing raise after replay
- confidence: sure

## The Three.js panel picker can branch the tape before it picks
- where: site/src/live/guides/three.ts:163 (point)
- scenario: Pause the stage with its own Pause button, rewind with a debug hold to a pose with later hover calls still recorded, then release the debug hold while leaving the stage paused. Arm Pick and move onto a different mesh. The canvas pointer-move handler forces a fade or cue and cuts the saved future before the panel intercepts the pick click. Inspecting a historical subject should preserve the recording.
- evidence: read
- severity: medium
- fix: packages/panel/src/picking.ts
- size: design
- cause: the demo treats inspection pointer movement as an animation edit
- confidence: sure

## A focus restore can erase history after a seek during the blur settle
- where: site/src/live/guides/react-stage.tsx:89 (StageProvider loop setup)
- scenario: Keep breathing enabled, switch focus to detached DevTools, and let the stage settle. While the page is still unfocused, use a debug hold to seek to a frame before blur where the same breathe handle is live, then release the debug hold. Return focus. The loop still holds its pre-seek settle object and calls rise on that live handle. The handle records the call even when already raised, discarding the saved future. The Three.js loop has the same path for its bob, spin, and wave handles.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts, site/src/live/settle.ts, site/src/live/guides/three.ts
- size: function
- cause: the focus settle retains handles across a seek and writes them on resume
- confidence: sure

## The report scrubber snaps back while the debug panel holds the mix
- where: site/src/live/guides/in-order.ts:185 (onInput)
- scenario: Hold the report mix in the debug panel, then drag the report's own time slider back. The debug hold defers the host's mix.seek until release, but onInput immediately refreshes the slider from the old mix time. The thumb snaps back and the report shows its old pose. Releasing the debug hold later runs the queued slider seeks. The scrubber should either move the held pose or visibly be unavailable during the hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the input handler assumes a host seek takes effect synchronously under a debug hold
- confidence: sure

## Data loaded can hide the recorded future without replacing it
- where: site/src/live/guides/in-order.ts:137 (onLoad)
- scenario: Click Data loaded, let the badge animate, then use a debug hold to rewind before the click. Press Data loaded again without releasing the hold. The host announcement changes the current mix, but the hold suppresses its tape record while future calls exist. onLoad still lowers the slider maximum to the current time as if the old future were replaced. The original load is still on the tape and the new announcement cannot be reproduced by another seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the load handler assumes the announcement always creates a recorded branch
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 6 findings, files read: 7 -->
