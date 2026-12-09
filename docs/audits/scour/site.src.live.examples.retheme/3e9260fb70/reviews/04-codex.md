## Stopping the inks example leaves its swatch grid in the host
- where: site/src/live/examples/inks.ts:37 (demo setup)
- scenario: Mount the example, call its returned stop function, and mount it again in the same host → the old grid stays visible and a second grid is appended. Stopping should remove the grid owned by the example.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing DOM teardown registration
- confidence: sure

## Stopping the retheme example leaves a dashboard and inactive controls in the host
- where: site/src/live/examples/retheme.ts:112 (demo setup)
- scenario: Mount the example and call its returned stop function → the buttons lose their click handlers but remain visible with the mock dashboard. Mounting again appends another dashboard and set of controls. Stopping should remove the example's wrapper.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing DOM teardown registration
- confidence: sure

## Glow snaps a card to full lift when the pointer enters before the first draw
- where: site/src/live/examples/glow.ts:64 (demo setup)
- scenario: Enter a card between mount and the first animation frame, as the glow test does by dispatching pointerover immediately after mount → the first probe sees a target of 1 and lag initializes directly at 1. The card jumps to full lift and glow without the documented rise from rest.
- evidence: read
- severity: low
- fix:
- size: line
- cause: lag initializes at the first input value
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 3 findings, files read: 4 -->
