## The scrubber's future dots disappear when their poses match the current dots
- where: site/src/styles/guide-scrubbing.css:36 (.scrub-ghost)
- scenario: Pause the scrubbing guide with an idle dot symmetrically placed in its bob cycle 250 ms before and after a peak. Its current and 500 ms ahead positions coincide. The dashed future marker is painted completely beneath the solid dot, so the projected sample disappears at the crossing instead of remaining legible.
- evidence: read
- severity: low
- fix: site/src/styles/guide-scrubbing.css
- size: line
- cause: coincident layers share a footprint and paint the ghost first
- confidence: sure

## Keyboard focus suppresses the debugging lamp's pulse in forced colors
- where: site/src/styles/guide-debugging.css:47 (.debug-lamp:focus-visible)
- scenario: In Windows High Contrast, Tab to lamp A or C while the idle voices run. The focus rule replaces the glow-dependent outline with a fixed outline, so the pulse vanishes from the lamp being operated while the same animation remains visible on the other pulsing lamp.
- evidence: read
- severity: low
- fix: site/src/styles/guide-debugging.css
- size: function
- cause: pulse and focus compete for the same outline
- confidence: sure

## Stack-order chips lose their color key in forced colors
- where: site/src/styles/rig.css:91 (.rig-chip-a, .rig-chip-b, .rig-chip-c)
- scenario: Open the stack-order demo in Windows High Contrast. The three chips lose their orange, teal, and purple backgrounds while the canvas still draws its layers in those colors. The letters remain readable, but the viewer loses the color key for mapping them to the canvas.
- evidence: read
- severity: low
- fix: site/src/styles/rig.css
- size: line
- cause: forced-colors adjustment applies to the key but cannot recolor the canvas pixels
- confidence: sure

## Ledger swatches disappear from the voice color key in forced colors
- where: site/src/styles/explainer.css:116 (.swatch)
- scenario: Open an explainer with the voice ledger in Windows High Contrast. The background-only swatches are forced to the surrounding background, so the ledger stops showing which voice represents each plotted color while the canvas still displays those colors.
- evidence: read
- severity: low
- fix: site/src/styles/explainer.css
- size: line
- cause: background-only data marks inherit forced-colors adjustment
- confidence: sure

## Live demo controls have no room for the focus-pause message at large text sizes
- where: site/src/styles/live.css:55 (.stage-controls)
- scenario: On a 400 CSS px viewport with a 32 px default font size, run a demo and move focus away from the window. Pause and Run again take nearly the entire width because both stay on one line and cannot shrink. The focus-pause message collapses to a narrow column and spills over the drawing below the fixed control strip. It should remain readable without covering the demo.
- evidence: read
- severity: low
- fix: site/src/styles/live.css
- size: function
- cause: an absolutely positioned nonwrapping row shares a fixed-height stage allowance
- confidence: likely

## Status-light rows crowd out query names on narrow screens with enlarged text
- where: site/src/styles/guide-status-lights.css:10 (.status-row)
- scenario: At 400 CSS px with a 32 px default font size, fetch builds in the Status Lights guide. The minimum width of the light, the longest state word, Fetch, and the column gaps leaves the query name almost no space. Its text runs into the state column and the right side of the row can be clipped by the stage. The name, state, and button need to reflow together.
- evidence: read
- severity: medium
- fix: site/src/styles/guide-status-lights.css
- size: function
- cause: four persistent columns reserve no minimum space for the query name
- confidence: likely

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

<!-- done: 6 findings, files read: 10 -->
