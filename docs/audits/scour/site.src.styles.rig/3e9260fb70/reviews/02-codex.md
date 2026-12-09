## React guide cards ignore mouse and touch input
- where: site/src/styles/guide-react.css:13 (.live .react-demo .card)
- scenario: Hover or tap a card in the From React demo → the shared .live .card rule sets pointer-events: none, and the guide's rule changes only the cursor. Pointer events hit the wrapper instead, so the button's hover and click handlers never cue the effects. Tab and Enter still activate the card.
- evidence: read
- severity: medium
- size: line
- cause: shared card hit testing disabled
- confidence: sure

## Lit debugging lamps wash out their labels in dark mode
- where: site/src/styles/guide-debugging.css:17 (.live .debug-lamp)
- scenario: Open the Debugging guide in dark mode and wait for lamp A or C to pulse → at peak glow the button mixes almost entirely to #e6b545 while its letter stays #e3e7ed, roughly 1.5:1 contrast. The letter identifying the lamp becomes hard to read at the very moment the guide draws attention to it.
- evidence: read
- severity: medium
- size: line
- cause: fixed theme text color over animated fill
- confidence: sure

## The report underline disappears in forced colors
- where: site/src/styles/guide-in-order.css:29 (.live .in-order-rule)
- scenario: Play the Effects in order demo with Windows contrast themes enabled → the empty span's background is forced to Canvas, the same background as the report card. The scale animation still runs, but no line is visible.
- evidence: read
- severity: medium
- size: line
- cause: rule drawn only with a forced background color
- confidence: sure

## The debugging demo loses its pulse in forced colors
- where: site/src/styles/guide-debugging.css:17 (.live .debug-lamp)
- scenario: Open the Debugging guide in a Windows contrast theme and watch lamps A and C → the browser forces their backgrounds to ButtonFace, so changing --glow has no visible effect. The debug readout still shows the pulse voice.
- evidence: read
- severity: medium
- size: function
- cause: animated glow rendered only as a forced background
- confidence: sure

## The patch-library fault buttons lose their selected state in forced colors
- where: site/src/styles/rig.css:64 (.live .rig-row button[aria-pressed='true'])
- scenario: Enable “Share one state” in a Windows contrast theme → aria-pressed becomes true, but the only visual changes are background and border colors. Both get mapped to the same system colors as the other buttons, so a sighted reader cannot tell which fault they switched on from the controls.
- evidence: read
- severity: medium
- size: line
- cause: pressed state conveyed only by overridden colors
- confidence: sure

## The retheme demo stops showing its theme changes in forced colors
- where: site/src/styles/rig.css:123 (.live .mock > *)
- scenario: Select another brand in the Retheme example with a Windows contrast theme enabled → blits changes the mock's foreground, background and border tokens, but the browser paints the mock with system colors. The mock stays visually the same as the brand changes.
- evidence: read
- severity: medium
- size: line
- cause: forced colors applied to the color demonstration
- confidence: sure

## Wrapped live controls overlap the demo drawing
- where: site/src/styles/live.css:53 (.stage-controls)
- scenario: Run the Three.js guide in a narrow window or zoom until the stage is about 240 CSS pixels wide, then switch focus away → “Paused — focus to resume” wraps below Pause and Run again, but the absolute control group still gets only 2.6rem of stage clearance. The status text then overlaps the top of the canvas.
- evidence: read
- severity: low
- size: design
- cause: fixed clearance for a wrapping overlay
- confidence: likely

## Play and pause glyphs can disappear in light forced-color themes
- where: site/src/styles/glyph.css:21 ([data-glyph]::before)
- scenario: Use a forced-color theme with light ButtonFace and dark ButtonText → the button label uses the forced foreground, but the opted-out pseudo-element can retain the authored light --paper foreground for its currentColor fill. The glyph becomes nearly invisible against the light button face while the label remains legible.
- evidence: read
- severity: low
- size: line
- cause: glyph opts out without using a system foreground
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

<!-- done: 8 findings, files read: 10 -->
