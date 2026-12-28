## A touch dragged from the stage padding onto a card never lights it
- where: site/src/live/examples/glow.ts:57 (demo setup)
- scenario: On a touchscreen with implicit pointer capture, start a horizontal drag on the stage's top padding and slide onto a card. The padding belongs to the enclosing stage, outside the demo root. Capture stays on the stage, so the card never receives the boundary event that sets its hover weight. The card should rise and glow when the contact reaches it, as it does when the drag starts on another card.
- evidence: read
- severity: low
- fix: site/src/live/examples/glow.ts
- size: function
- cause: card detection relies on boundary events suppressed by capture outside the demo root
- confidence: sure

## Hover Glow releases pointer capture held by sibling controls
- where: site/src/live/examples/glow.ts:58 (demo setup)
- scenario: Mount Glow in a root that already contains a drag control, as the demo supports mounting alongside existing children. When that control explicitly captures a mouse pointer for a drag, its gotpointercapture event bubbles to the root. Glow releases the capture, so the control stops receiving drag events once the pointer leaves its bounds. The control should retain its capture.
- evidence: read
- severity: low
- fix: site/src/live/examples/glow.ts
- size: line
- cause: root capture listener releases capture without checking the owner or pointer type
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
