## Frame-loop input bypasses the demo paint and failure lifecycle
- where: site/src/live/guides/frame-loop.ts:123 (demo setup)
- scenario: The ticker guide registers its own seek paint and draws directly from its wake listener when paused. Because it never installs a demo frame, seeking and paused input bypass the shared paint path, and a draw or probe failure reaches the ticker or mix callback instead of the demo's failure handler and teardown. CLAUDE.md requires demo sync and paint to go through the shared lifecycle.
- evidence: read
- severity: low
- fix: site/src/live/demo.ts
- size: design
- cause: ticker is wired outside the demo frame lifecycle
- confidence: sure

## Two breathing clicks during a debugger hold queue the same edit
- where: site/src/live/guides/react-stage.tsx:237 (BreatheSwitch)
- scenario: Hold the running cards mix in the debugger, click Stop breathing twice, then free it. Both clicks read the same running state before the deferred calls execute and queue a stop. The first call stops breathing, and the second should toggle it back on.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: toggle direction captured before deferred execution
- confidence: sure

## React controls bypass input repaint when the mix stays inert
- where: site/src/live/guides/react-stage.tsx:184 (Card)
- scenario: The React guide attaches its pointer and button handlers directly and never runs them through the demo input lifecycle. Its only fallback for paused input is the loop's wake subscription, which schedules a paint only when the mix signals a wake. CLAUDE.md requires demo input through the shared input path so each edit gets its paint even while paused.
- evidence: read
- severity: low
- fix: site/src/live/guides/react.ts
- size: design
- cause: React controls bypass the shared input path
- confidence: sure

## Breathing input changes hover before its deferred edit runs
- where: site/src/live/guides/react-stage.tsx:238 (BreatheSwitch)
- scenario: Seek under a debugger hold to a time when Channel is raised, keep the pointer outside it, and click the breathing switch. Hover reconciliation calls fade on the raised voice immediately while the breathing call waits for free. This changes the held mix's hover state early, even though the switch intends to defer the complete action.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover reconciliation sits outside the deferred call
- confidence: sure

## Three.js hover sticks to a part after it moves away from a still pointer
- where: site/src/live/guides/three.ts:160 (point)
- scenario: Place the pointer near the upper edge of a bobbing mesh and stop moving it. The next frames can move that mesh completely out from under the pointer while the glow persists. The canvas stays under the pointer, so neither pointermove nor pointerleave runs even though the ray would now miss.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: moving scene is hit-tested only on pointer and focus events
- confidence: sure

## Moving out of the Three.js canvas cuts the tape that moving within it preserves
- where: site/src/live/guides/three.ts:165 (leave)
- scenario: Pause the demo with its play control, seek the panel back to a recorded glow with its later fade still ahead, and move the pointer off the canvas. A move within the canvas preserves the recorded future through hasFuture, but crossing the canvas boundary calls m.call and replaces the recorded future with a fade at the seek position.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: leave path bypasses the future guard
- confidence: sure

## Frame-loop blur leaves a stationary trip visibly displaced
- where: site/src/live/guides/frame-loop.ts:205 (blur)
- scenario: Use the debug panel to hold the mix at rate zero midway through a trip, leaving the bar away from its starting position. After the ticker goes idle, switch windows. The blur handler treats inert as already at rest and stops without reducing gain, so the bar stays displaced instead of settling as the shared loop does.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inertness is used as a test for the resting pose
- confidence: sure

## Frame-loop focus settle paints twice for one counted frame
- where: site/src/live/guides/frame-loop.ts:140 (unwake)
- scenario: Blur the page during a trip. Each settling gain change before sync normally stirs the mix, and its wake listener draws immediately because playing is false. The ticker then syncs and draws again in frames.after, while advancing the visible frames counter just once. The first draw uses the previous mix time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: wake paint runs synchronously during the ticker's settle
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 8 findings, files read: 6 -->
