## Lamp glow removes the keyboard focus indicator in forced colors
- where: site/src/styles/guide-debugging.css:42 (.live .debug-lamp)
- scenario: With Windows High Contrast active, Tab to lamp B or D in the debugging guide. Only A and C receive the pulse voice, so B and D have zero glow. The author outline width is therefore zero even while either button has keyboard focus, leaving no visible focus indicator.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: decorative outline overrides native focus outline
- confidence: sure

## The debugging guide clips its weight column behind a keyboard-inaccessible scroll area
- where: site/src/styles/guide-debugging.css:29 (.live .rig-read.debug-read)
- scenario: On a narrow page in a browser that requires tabindex to keyboard-focus a scroll container, such as Safari, the fixed-width voice table extends past the readout. The weight column is at the right end. The readout is a plain paragraph with no focusable descendants, so a keyboard-only reader cannot scroll it to see that column.
- evidence: read
- severity: medium
- fix: site/src/live/guides/debugging.ts
- size: line
- cause: nonfocusable horizontal scroll container
- confidence: likely

## The nine introductory dots are squeezed into ovals on phone widths
- where: site/src/styles/live.css:29 (.live .dots)
- scenario: Open the introductory DOM demo at a 375 CSS pixel viewport. It renders nine dots with eight gaps, while the gap formula reserves space for six gaps and at most eight dots. The gaps reach 20px each at that width, so flexbox shrinks the buttons to about 18px wide while keeping their 24px height.
- evidence: read
- severity: low
- fix:
- size: line
- cause: gap calculation assumes a shorter row
- confidence: sure

## The focus-to-resume instruction gets cut off on phones
- where: site/src/styles/live.css:83 (.stage-hint)
- scenario: Start a live demo in a 320 CSS pixel window and switch focus away. The Pause and Run again buttons take their full widths, so the no-wrap status text is ellipsized before it can tell the reader to focus the window to resume.
- evidence: read
- severity: low
- fix:
- size: function
- cause: status shares a fixed single row with nonshrinking buttons
- confidence: sure

## The C cue chip uses insufficient text contrast
- where: site/src/styles/rig.css:97 (.live .rig-chip-c)
- scenario: In Stack order, C is rendered as 0.8rem white text on #8a5cf0. The pair gives about 4.3:1 contrast, below 4.5:1 for text that size, making C harder to distinguish when checking cue order.
- evidence: read
- severity: low
- fix:
- size: line
- cause: white foreground on mid-luminance purple
- confidence: sure

## Selected rig controls have no distinct keyboard focus indicator in forced colors
- where: site/src/styles/rig.css:188 (.live .rig-row button[aria-pressed='true'])
- scenario: In forced colors, Tab from an unselected blend-mode button to the selected one in Stack order. The selected button already has an inset outline and the pressed selector overrides the site's focus-visible outline and offset. Its appearance stays the same when it gains focus.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: selected and focus states compete for the same outline
- confidence: sure

## The play and pause glyphs can blend into forced-color button faces
- where: site/src/styles/glyph.css:22 ([data-glyph]::before)
- scenario: Open a demo with a light Windows contrast theme whose button face is white and text is dark. The glyph opts out of forced colors and draws with the inherited author color, which is the site's near-white paper color. The button label gets the system text color, but its icon is near-white on white.
- evidence: read
- severity: low
- fix:
- size: line
- cause: forced-color opt-out leaves currentColor on the author palette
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
