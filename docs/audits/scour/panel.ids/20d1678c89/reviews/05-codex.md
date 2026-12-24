## A captured pointer can pick the subject it started on after release over a different subject
- where: packages/panel/src/picking.ts:137 (onClick)
- scenario: With page picking armed and no custom picker, press a listed draggable element that captures the pointer, drag over a different listed element, and release while captured. The pointer click is targeted at the capturer, so its composed path selects the drag source. The stationary hover uses coordinate hit testing and can already show the element at the release point. Pointed picking should use the visible hit at those coordinates.
- evidence: read
- severity: medium
- size: function
- cause: event target used as a geometric hit test
- confidence: sure

## A custom picker can disarm picking and still have its click consumed
- where: packages/panel/src/picking.ts:139 (onClick)
- scenario: An app's custom pick callback sends an arm-off command when its own interaction takes precedence, then returns a listed subject or falls back to the clicked element. The click handler still cancels the browser action, stops propagation, and can change the selected subject. Disarming during lookup should invalidate the in-flight pick, as it does for hover.
- evidence: read
- severity: medium
- size: function
- cause: click lookup has no arming validity check
- confidence: sure

## The viewport outline disappears behind a modal dialog
- where: packages/panel/src/outline.ts:22 (Outline.show)
- scenario: Put a listed subject inside a dialog opened with showModal(), then hover the subject while page picking is armed. The outline is appended under the document root in the ordinary stacking order, below the browser's top layer even with its maximum z-index. The dialog or its backdrop covers the highlight that should mark the subject.
- evidence: read
- severity: medium
- size: function
- cause: outline outside the subject's top layer
- confidence: sure

## A named custom one-axis array channel changes plot keys between probe and pull
- where: packages/panel/src/pose.ts:117 (pulledPose)
- scenario: Use a custom Channel<number[]> with kind 'custom-axis', rest [0], and one-axis merge, scale and lerp, then alternate probe and pull for the same subject. The engine's pull layout recognizes the array rest, but the panel reconstructs a scalar from the one-number column because the kind lacks the 'vec(' prefix. The same channel appears as axis[0] on probe frames and axis on pull frames, splitting one trace into two.
- evidence: read
- severity: medium
- fix: src/types/watch.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: array shape inferred from a kind name
- confidence: sure

## A grid can stamp the backfill outside its ten-second window
- where: packages/panel/src/samples.ts:68 (backfill)
- scenario: Pick a subject at mix time 10650 with 20000 ms retained and a 1000 ms grid anchored at zero. The first historical request is at 650, but its plot sample is stamped at 0 and accepted. The documented ten-second backfill starts at 650, so the plot should omit the sample stamped earlier than that bound.
- evidence: read
- severity: low
- size: line
- cause: window checked before grid rounding
- confidence: sure

## Files read
packages/panel/src/ids.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts
packages/panel/src/pose.ts
packages/panel/src/samples.ts

<!-- done: 5 findings, files read: 5 -->
