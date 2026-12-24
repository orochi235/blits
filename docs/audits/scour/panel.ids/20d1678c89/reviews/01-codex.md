## Pointer capture makes picking use the capture target instead of the subject under the pointer
- where: packages/panel/src/picking.ts:122 (onMove)
- scenario: On a page with watched DOM subjects, a drag surface captures the pointer on pointerdown. Move over a different watched element while held. The move handler outlines the capture target through the event path, while the next animation frame hit-tests the coordinates and outlines the element underneath. Releasing while capture is active can also pick the capture target because the pointed click uses its event path. Hover and pointed selection should agree on the element under the coordinates.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: captured event paths used as hit-test results
- confidence: sure

## A pick callback that disarms picking can still consume the click and select a subject
- where: packages/panel/src/picking.ts:132 (onClick)
- scenario: An app-provided pick callback synchronously sends the panel an arm-off command and returns a watched subject. The running click handler continues after the callback, cancels the page click and selects the returned subject even though picking was canceled. The handler should discard results from the canceled arming session.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: click result used after arming state changes
- confidence: sure

## A transformed page root displaces and scales the subject outline
- where: packages/panel/src/outline.ts:22 (Outline.show)
- scenario: A page applies `transform: scale(.9)` to its root element. The subject's bounding rect already includes that transform, but the fixed outline is inserted under that same root, which establishes its containing block and transforms it again. The outline appears at the wrong position and size instead of matching the subject's viewport rectangle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: viewport coordinates applied inside a transformed containing block
- confidence: sure

## Pulling a one-element array channel moves its value to a different plot series
- where: packages/panel/src/pose.ts:117 (pulledPose)
- scenario: Define a custom channel for a one-element numeric array with `rest: [0]` and a custom kind. The engine's pull layout supports the array because it derives width and shape from that rest. When the host probes, a field named `offset` plots as `offset[0]`. When the host pulls the same field instead, the panel collapses the one-number row into a scalar and plots it as `offset`, creating two series for one axis.
- evidence: read
- severity: medium
- fix: src/types/watch.ts, src/engine/mix/debug/tap.ts, src/engine/mix/debug/frame.ts
- size: design
- cause: array shape inferred from display kind instead of the pull layout
- confidence: sure

## Files read
packages/panel/src/ids.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts
packages/panel/src/pose.ts
packages/panel/src/samples.ts
<!-- done: 4 findings, files read: 5 -->
