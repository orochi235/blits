## The selected debugging lamp stops showing its glow when it has keyboard focus
- where: site/src/styles/guide-debugging.css:47 (.debug-lamp:focus-visible)
- scenario: In Windows High Contrast, use Tab to focus lamp A and Space to select it. A's pulse still changes its glow value, but its outline stays a constant 2 px until focus moves away. The playback glow should remain visible alongside the focus ring.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: glow and focus share one outline
- confidence: sure

## Scrubbing dots look clickable after the debug panel disables them
- where: site/src/styles/guide-scrubbing.css:29 (.scrub-dot)
- scenario: Hold the scrubbing mix in the debug panel. The demo sets each hop button's disabled property, but each dot keeps the same fill and pointer cursor. A visitor trying to hop a dot gets no response and no visual indication that the button is unavailable.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: enabled styling also applies to disabled buttons
- confidence: sure

## Replies lose their flash in Windows High Contrast
- where: site/src/styles/guide-status-lights.css:22 (.status-light)
- scenario: Open the Status lights guide with forced colors active and fetch a query. The guide shows the busy pulse and state, but the response flash disappears because the browser suppresses the box shadow, the only rendering of the flash value. The forced-colors rule preserves the lamp fill and adds a static border.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: flash is rendered only as a box shadow
- confidence: sure

## The pause hint can extend into the live demo at narrow widths
- where: site/src/styles/live.css:55 (.stage-controls)
- scenario: On a narrow viewport with enlarged text, start a live demo and switch focus away. Pause and Run again stay on one line and cannot shrink, so the focus hint either wraps into the artwork or is squeezed out. The absolute control row cannot increase the fixed space reserved by the stage.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx, site/src/styles/rig.css
- size: function
- cause: fixed stage inset for a variable-height overlay
- confidence: likely

## The report's unrevealed text is exposed to screen readers
- where: site/src/styles/guide-in-order.css:39 (.in-order-rest)
- scenario: Seek to the beginning of the Effects in order demo and read the card with a screen reader. The heading and report text are already exposed because the span containing the unrevealed text only has zero opacity. Its space needs to be reserved without exposing its contents before their reveal.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: opacity hides pixels but leaves text in the accessibility tree
- confidence: sure

## Dimmed ledger values fall below readable text contrast
- where: site/src/styles/explainer.css:112 (.ledger tr.gone > td)
- scenario: Turn off a voice whose row still displays weights or channel values. The ledger keeps the numbers but draws them at 40% opacity against the paper color. With the light theme's ink and paper, even the normal ink color drops below 3:1 contrast and the values are small monospace text.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: row status dims the numeric text with opacity
- confidence: sure

## Disabled rig controls keep their enabled appearance
- where: site/src/styles/rig.css:56 (.rig-row button)
- scenario: Hold the Debugging guide's mix in the panel. The demo disables Hop and Stop idle, but the rig button rule applies the same text color, background, border, and pointer cursor to both. The normal-color view gives no visual feedback that clicks are disabled.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: rig button styling ignores disabled state
- confidence: sure

## Files read

site/src/styles/explainer.css
site/src/styles/glyph.css
site/src/styles/guide-debugging.css
site/src/styles/guide-in-order.css
site/src/styles/guide-patch-library.css
site/src/styles/guide-react.css
site/src/styles/guide-scrubbing.css
site/src/styles/guide-status-lights.css
site/src/styles/live.css
site/src/styles/rig.css

<!-- done: 7 findings, files read: 10 -->
