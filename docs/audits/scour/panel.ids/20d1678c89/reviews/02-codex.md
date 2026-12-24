## Moving from the panel to the page under a stationary pointer never restores hover
- where: packages/panel/src/picking.ts:124 (onMove)
- scenario: While armed, move onto the panel and stop, then close or move the panel with the keyboard so a watched page element is exposed under the pointer. The move over the panel cleared the remembered coordinates and stopped following, so the newly exposed subject stays unoutlined until the pointer moves. Refresh should keep tracking the point and suppress hits only while the panel covers it.
- evidence: read
- severity: medium
- size: line
- cause: panel hit discards the pointer position
- confidence: sure

## Captured pointer events can pick an element that is no longer under the pointer
- where: packages/panel/src/picking.ts:139 (onClick)
- scenario: A watched draggable element calls setPointerCapture on pointerdown. Drag onto another watched element and release. The click can target the capture element, so the default picker selects that element from the event path even though frame refresh hit-tests and outlines the element under the release point. A pointed click should use the same hit test as refresh.
- evidence: read
- severity: medium
- size: function
- cause: pointed events use the delivery path instead of the hit-test path
- confidence: sure

## A picker that cancels picking still consumes the click
- where: packages/panel/src/picking.ts:139 (onClick)
- scenario: A custom pick callback disposes the agent or sends an arm-off command during a physical click, then returns normally. The click handler continues through preventDefault and stopPropagation, so the underlying button never receives the click even though the callback already canceled picking. If it only disarmed, the handler can also select a subject after cancellation.
- evidence: read
- severity: medium
- size: function
- cause: click handling does not recheck the armed session after the callback
- confidence: sure

## A pulled one-element custom array channel changes its plot key
- where: packages/panel/src/pose.ts:117 (pulledPose)
- scenario: Define a custom Channel<number[]> with rest [0] and a kind such as 'custom-sum', using the public Channel contract. For a channel named x, a probe of a pose with x: [5] plots x[0]. A pull of that same channel writes one axis and the panel decodes it as scalar x. Alternating probe and pull creates two broken traces for the same channel.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/layout.ts, src/engine/mix/debug/tap.ts, src/types/watch.ts
- size: design
- cause: pull metadata loses the distinction between scalar and array storage
- confidence: sure

## A delayed frame fills missing channels from a newer visit
- where: packages/panel/src/samples.ts:35 (sampleOf)
- scenario: Register a watch callback before the panel's watcher. After a host pull of only x, let that callback advance the mix once when the frame is delivered. The panel then combines the recorded x with y read at the new mix time, and stamps both with the old frame's time. The partial sample should retain the old visit's values or leave y absent if that visit cannot be read.
- evidence: read
- severity: medium
- size: function
- cause: fallback reads the current mix instead of the delivered visit
- confidence: sure

## Hovering a hidden subject draws an outline at the viewport origin
- where: packages/panel/src/picking.ts:65 (redraw)
- scenario: Hover a watched element's row while the application hides the element with display:none or removes it without dropping its cue. The element has no client rectangles and getBoundingClientRect returns a zero rect at the origin. Outline.show still adds its two-pixel borders there. The row should have no on-page outline while its subject has no box.
- evidence: read
- severity: low
- size: line
- cause: DOM fallback treats an absent layout box as outline geometry
- confidence: sure

## The outline is hidden behind modal dialogs
- where: packages/panel/src/outline.ts:22 (Outline.show)
- scenario: Open a native dialog with showModal and hover the panel row for a watched element inside that dialog. The outline is appended under document.documentElement in the regular stacking order. The dialog and its backdrop are in the top layer, so the outline cannot paint above the dialog even at the maximum z-index. The subject inside the dialog should have a visible outline.
- evidence: read
- severity: low
- size: design
- cause: outline rendering never enters the top layer
- confidence: sure

## Files read

packages/panel/src/ids.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts
packages/panel/src/pose.ts
packages/panel/src/samples.ts

<!-- done: 7 findings, files read: 5 -->
