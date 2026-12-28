## Motion option signals are missing from the signal flow
- where: apps/playground/src/blits/flow.ts:96 (flowOf)
- scenario: In the spring retarget preset, add an `amount` level and set the spring's `to` expression to `(s, set) => [0, 30 * level("amount")(s, set)]`. The motion compiler supplies the level binding to that callback, but the diagram leaves the level disconnected from the spring and the offset fold omits it. A function patch reading the same level gets a dependency edge.
- evidence: read
- severity: medium
- size: function
- cause: patch dependency collection visits only function patches
- confidence: sure

## A channel fold can display a rest from a different kit
- where: apps/playground/src/blits/flow.ts:172 (foldOf)
- scenario: For a composition with a glow writer and glow set to `mean`, use the two-argument `foldOf(flowOf(comp), 'glow')` pattern used by the fold story and tests. The diagram shows a mean channel with a rest of 0 from the default max channel, but mean has no rest. The UI's explicit kit also disagrees with the player for ordered color modes with more than four voices. With five voices and overlay selected, FlowPanel constructs a four-layer rest while compile builds a five-layer rest.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/FlowPanel.tsx
- size: design
- cause: fold rest comes from a kit independent of the diagram's compiled mix
- confidence: sure

## A valid whole weight can lose its source port when drawn as a signal
- where: apps/playground/src/blits/flowSignals.ts:308 (Builder.field)
- scenario: Set a voice's weight to `input(() => matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1)` in the browser, then try to wire that weight to another voice in Both. The compiler accepts the weight, but the diagram represents it as a signal and exits before recording the whole weight. The nested-fragment global allowlist does not include `matchMedia`, so the node has no source port. Writing the same weight as an arrow callback exposes a source port.
- evidence: read
- severity: medium
- size: function
- cause: successful signal recognition bypasses whole-weight source registration
- confidence: sure

## A span diagram shows an old stagger share after switching to queue order
- where: apps/playground/src/blits/params.ts:134 (spanParams)
- scenario: Set a span to stagger with a share of 0.75 in the group panel, then change the order to queue. The panel hides share and the engine queues at the end of each child, but Flow and Both still show `share 0.75` as a parameter of the active queue.
- evidence: read
- severity: low
- size: line
- cause: share display ignores the effective span order
- confidence: sure

## A nested span displays its two different priorities under the same name
- where: apps/playground/src/blits/params.ts:158 (groupParams)
- scenario: Put a span inside another span. Give the inner span required priority for fitting its children and weak priority as a child of the outer span. The compiler gives those two settings separate effects, but its node and box show `priority required` and `priority weak` without identifying which fit each controls.
- evidence: read
- severity: low
- size: line
- cause: span priority and parent fit priority share a display label
- confidence: sure

## Removing a patch's step leaves stepping settings visible in the diagrams
- where: apps/playground/src/blits/params.ts:145 (voiceParams)
- scenario: On a function patch with a state step, set the per-voice interval to 20 ms and catch-up to fresh, then clear the step callback in PatchPanel. The Voice panel hides those settings because the patch no longer steps, but its Flow and Both nodes still advertise `step 20 ms` and `catch-up fresh` even though neither affects the patch.
- evidence: read
- severity: low
- size: line
- cause: stepping settings are drawn without checking for a step callback
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 6 findings, files read: 4 -->
