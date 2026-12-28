## Sticky API filters can cover the export link that has keyboard focus
- where: site/src/styles/api.css:189 (.api-index)
- scenario: In the reference index, scroll partway through the exports, focus a visible link and press Shift+Tab toward the links above it. The browser can leave the newly focused link inside the scrollport but behind the opaque sticky filter and sort controls. The focused link should remain visible during keyboard navigation.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sticky controls have no corresponding focus scroll clearance
- confidence: likely

## Forced colors remove the Glow demo's animated glow
- where: site/src/styles/examples.css:44 (.live .card)
- scenario: Open the Glow example in Windows High Contrast and hover a card. The card still lifts, but the demo's animated --glow value affects only box-shadow, which forced colors suppress. The glow channel should still produce a visible change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: animation rendered solely through box-shadow
- confidence: sure

## Panel seeks can make the frame-loop guide's rate readout reflow the controls
- where: site/src/styles/guide-frame-loop.css:3 (.live .grid-rate)
- scenario: With the debug panel open, seek just one of the frame-loop demo's clocks back across a rate change. The readout changes from one five-character value such as 1.00× to two values such as 1.00× 0.50×. It grows beyond 5ch, shrinking the slider and, near the row's wrap threshold, moving the readout onto a new line. The rate display should reserve room for the values the demo emits.
- evidence: read
- severity: low
- fix:
- size: line
- cause: minimum width accounts for only one rate
- confidence: sure

## High Contrast removes the API deep-link target marker
- where: site/src/styles/api.css:339 (.api-rows tr:target)
- scenario: Open the reference at #api-Mix.now with Windows High Contrast enabled. The URL scrolls to the member, but its marker is a background tint that the browser replaces with the page background. The linked row should remain distinguishable from adjacent rows.
- evidence: read
- severity: low
- fix:
- size: line
- cause: target marker relies on an author background color
- confidence: sure

## Prose links are hard to identify before hover
- where: site/src/styles/site.css:56 (a)
- scenario: Read the frame-loop guide in light mode and look for the inline Time or Patch state link. The text inherits the paragraph's color, leaving a thin underline with about 1.39:1 contrast against the page as the only visual cue before hover or focus. Readers should be able to spot the links at rest.
- evidence: read
- severity: low
- fix:
- size: line
- cause: decorative border color used as the only link cue
- confidence: sure

## Future timeline curves have low contrast against their tracks
- where: site/src/styles/timeline.css:48 (.timeline-ahead .timeline-curve)
- scenario: In light mode, open the home explainer's tracks and scrub near the start. The amber Wave curve ahead of the playhead is drawn at 45% opacity over a track tinted with the same amber, yielding about 1.48:1 contrast. A low-vision reader can lose the curve used to show how the voice changes over time.
- evidence: read
- severity: low
- fix:
- size: line
- cause: translucent stroke over a same-color tint
- confidence: sure

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-frame-loop.css
site/src/styles/site.css
site/src/styles/timeline.css

<!-- done: 6 findings, files read: 5 -->
