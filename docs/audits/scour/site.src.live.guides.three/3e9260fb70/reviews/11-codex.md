## The breathing switch queues the same action for two presses during a debugger hold
- where: site/src/live/guides/react-stage.tsx:237 (BreatheSwitch)
- scenario: Hold the cards mix in the debugger while it is breathing, click Stop breathing twice, then release the hold → both callbacks captured the same stop decision, so the second press does not reverse the first. The two queued toggles should apply in order to the state left by the preceding action.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: toggle direction sampled before deferred execution
- confidence: sure

## React demo inputs bypass the demo input lifecycle
- where: site/src/live/guides/react-stage.tsx:184 (Card)
- scenario: Hover or click a card or press the breathing switch → the React handlers mutate the mix outside the shared demo input path. For example, while the stage is paused, a card click relies on a later mix wake to draw the edit instead of the input path repainting it after the action, contrary to the repository's demo rules.
- evidence: read
- severity: low
- fix: site/src/live/guides/react.ts
- size: design
- cause: input registered directly on React elements
- confidence: sure

## Leaving the Three canvas can cut off recorded playback after a rewind
- where: site/src/live/guides/three.ts:165 (leave)
- scenario: Glow a mesh, move off it to record the fade, then seek back into the glow. Move across the canvas and out while still before the recorded fade → pointer movement preserves the recorded future via hasFuture, but pointerleave records a new fade and cuts the branch on a running transport. Leaving the canvas should honor the same future guard as moving within it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pointerleave bypasses hover's future guard
- confidence: sure

## A mesh can stay lit after it moves out from under a stationary pointer
- where: site/src/live/guides/three.ts:160 (point)
- scenario: Point near the moving edge of a bobbing or spinning mesh and hold the mouse still → the mesh glows and stays lit as the edge moves away. Picking uses the updated world transforms, but hover is only reconciled on pointer or focus events, so the glow can disagree with what is under the pointer indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hover reconciliation ignores scene movement
- confidence: sure

## Reduced-motion blur leaves the bar frozen away from rest
- where: site/src/live/guides/frame-loop.ts:205 (blur)
- scenario: With reduced motion enabled, switch windows halfway through a trip → the ticker stops with the last nonzero bar offset still on screen. The blur settle should snap the pose to rest immediately under reduced motion, while keeping the trip position for resume.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reduced-motion path skips settling and repaint
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 5 findings, files read: 6 -->
