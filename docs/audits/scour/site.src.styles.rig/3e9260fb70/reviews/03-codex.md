## React guide cards ignore mouse and touch interaction
- where: site/src/styles/guide-react.css:13 (.live .react-demo .card)
- scenario: Click or hover Channel in the From React guide. The rule sets a pointer cursor but leaves the shared .live .card rule's pointer-events: none in force. The buttons in react-stage.tsx never receive pointer entry or clicks, so neither hover nor click cues run. Keyboard activation still works.
- evidence: read
- severity: medium
- size: line
- cause: shared decorative card styles disable pointer targeting
- confidence: sure

## Debugging guide lamps stop showing the glow voice in forced colors
- where: site/src/styles/guide-debugging.css:17 (.live .debug-lamp)
- scenario: Run the Debugging guide in Windows High Contrast. Its idle pulse writes --glow on lamps A and C, but automatic forced colors replaces the mixed background with ButtonFace at every glow value. The lamps still bob and indicate selection, but there is no visible pulse. The patch-library lamps preserve their equivalent pulse by mixing system colors explicitly.
- evidence: read
- severity: medium
- size: line
- cause: pulse uses a background color that forced colors overrides
- confidence: sure

## Effects in order loses its underline animation in forced colors
- where: site/src/styles/guide-in-order.css:24 (.live .in-order-rule)
- scenario: Play the Effects in order guide in Windows High Contrast. The underline is an empty span whose only paint is a background. Forced colors replaces that background and the card's background with Canvas, so the underline remains invisible even when --under reaches 1.
- evidence: read
- severity: medium
- size: line
- cause: the underline relies entirely on a forced background color
- confidence: sure

## The stage controls can overlap the demo when the focus hint wraps
- where: site/src/styles/live.css:53 (.stage-controls)
- scenario: At a 320px viewport, move focus away while the three.js guide demo is playing. Pause and Run again take roughly 11rem together, and the “Paused — focus to resume” hint cannot fit alongside them as a single line in the available space. The absolutely positioned controls can grow below the stage's fixed 2.6rem reservation and overlap the top of the canvas during the focus-loss settle.
- evidence: read
- severity: low
- size: design
- cause: a wrapping overlay has a one-row space reservation
- confidence: likely

## Rig buttons lose their selected state in forced colors
- where: site/src/styles/rig.css:64 (.live .rig-row button[aria-pressed='true'])
- scenario: In Windows High Contrast, switch modes in Stack order or enable a fault in the Patch library guide. Those demos update aria-pressed, but the selected and unselected buttons have the same forced ButtonFace background and ButtonText border. The selection is visually indistinguishable after focus moves elsewhere.
- evidence: read
- severity: medium
- size: line
- cause: selected state changes only colors overridden by forced colors
- confidence: sure

## Retheme stops visually showing its palette changes in forced colors
- where: site/src/styles/rig.css:123 (.live .mock > *)
- scenario: In Windows High Contrast, try a different theme in the Retheme example. The mock still receives new --bg, --fg and --line values, but its elements are ordinary divs and spans whose foreground, background and border colors are forced to system colors. The theme changes still happen in the mix and its readout but are no longer visible in the mock that demonstrates them.
- evidence: read
- severity: medium
- size: function
- cause: the animated color sample is subject to automatic recoloring
- confidence: sure

## Stage glyphs can disappear against the button face in forced colors
- where: site/src/styles/glyph.css:22 ([data-glyph]::before)
- scenario: Use a white-background Windows High Contrast theme and look at a Live demo's Pause button. The button text is recolored to ButtonText, but forced-color-adjust: none on the pseudo-element lets its inherited author color, the near-white --paper, supply currentColor to the glyph. The pause bars can become nearly white on the forced white button face, even while the label remains legible.
- evidence: read
- severity: low
- size: line
- cause: opting out of recoloring also opts the glyph out of the forced inherited text color
- confidence: likely

## Files read

site/src/styles/glyph.css
site/src/styles/guide-debugging.css
site/src/styles/guide-in-order.css
site/src/styles/guide-patch-library.css
site/src/styles/guide-react.css
site/src/styles/guide-scrubbing.css
site/src/styles/guide-three.css
site/src/styles/live.css
site/src/styles/rig.css
site/src/styles/timeline.css

<!-- done: 7 findings, files read: 10 -->
