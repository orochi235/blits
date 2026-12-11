## Debugging lamps lose their keyboard focus ring in forced colors
- where: site/src/styles/guide-debugging.css:41 (.live .debug-lamp)
- scenario: Enable forced colors and Tab to lamp D in the Debugging guide. The lamp never receives a glow cue, so the higher-specificity outline rule overrides the site's focus-visible outline with a zero-width outline. Keyboard focus should remain visible independently of the animation.
- evidence: read
- severity: medium
- size: line
- cause: glow and keyboard focus share the same outline
- confidence: sure

## Scrubbing ghosts have too little contrast to reliably show the future position
- where: site/src/styles/guide-scrubbing.css:36 (.live .scrub-ghost)
- scenario: In the Scrubbing guide, watch a dot with its ghost separated against the stage background. Compositing the dashed border at 55% opacity gives about 2.10:1 contrast in light mode and 2.70:1 in dark mode, below 3:1 for the graphic that conveys the future position.
- evidence: read
- severity: low
- size: line
- cause: opacity reduces contrast on both stage palettes
- confidence: sure

## The live demo cuts off its resume instruction on mobile-width stages
- where: site/src/styles/live.css:79 (.stage-hint)
- scenario: Start a demo in a 320px-wide viewport, then move focus away from the window. The Pause and Run again buttons keep their widths, leaving the status about 85px in the control row. The nowrap ellipsis hides the instruction to focus the window to resume.
- evidence: read
- severity: low
- size: design
- cause: a single fixed-height controls row gives the status only leftover width
- confidence: likely

## Pressed rig buttons lose their distinct keyboard focus ring in forced colors
- where: site/src/styles/rig.css:187 (.live .rig-row button[aria-pressed='true'])
- scenario: In forced colors, activate a Patch library fault toggle with Space, then Tab away and back. The pressed selector wins over the site-wide focus selector for both outline and offset, so the toggle looks the same while focused and unfocused.
- evidence: read
- severity: medium
- size: line
- cause: pressed state overrides the keyboard focus outline
- confidence: sure

## Stack order’s C chip has insufficient contrast for its label
- where: site/src/styles/rig.css:97 (.live .rig-chip-c)
- scenario: Open Stack order and read the C chip in the right-hand order row. Its 0.8rem white letter on #8a5cf0 has a contrast ratio of about 4.31:1, below 4.5:1 for text of that size.
- evidence: read
- severity: low
- size: line
- cause: white text on the violet chip
- confidence: sure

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

<!-- done: 5 findings, files read: 10 -->
