## The home explainer ledger overflows a 320px viewport
- where: site/src/styles/explainer.css:65 (.ledger)
- scenario: Open the home explainer at 320 CSS pixels wide with its default voices enabled → the 288px content column cannot contain the checkbox, swatch and voice name plus the four nonwrapping numeric columns, including the seven-character tint hex value. The table extends outside the content column instead of fitting or scrolling within the explainer.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Ledger.tsx
- size: function
- cause: table minimum width exceeds the available width with no local overflow container
- confidence: likely

## The stage buttons lose their play and pause glyphs in forced colors
- where: site/src/styles/glyph.css:2 ([data-glyph]::before)
- scenario: Open a running live demo in Windows High Contrast with forced colors active → the pause glyph's gradient is suppressed and the play glyph relies on a forced background for an empty pseudo-element, so the shape indicators disappear against the button. The text labels remain.
- evidence: read
- severity: low
- fix:
- size: line
- cause: icons use backgrounds that forced colors overrides
- confidence: likely

## Vertical swipes on the timeline stop page scrolling and scrub the explainer
- where: site/src/styles/timeline.css:13 (.timeline)
- scenario: On a phone, start a vertical swipe over the home explainer's three open tracks while scrolling down the page → the browser cannot pan, and the pointer handler pauses and seeks the explainer. The timeline should reserve horizontal dragging for seeking and let readers scroll vertically.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Timeline.tsx
- size: function
- cause: all touch gestures are blocked and seeking starts before gesture direction is known
- confidence: sure

## The report announces “live” to screen readers before Data loaded
- where: site/src/styles/guide-in-order.css:52 (.in-order-badge)
- scenario: Read the Effects in order demo with a screen reader before clicking Data loaded, or after scrubbing back before it → the badge text is exposed even when its reveal is zero. Its status should be absent until the badge is revealed.
- evidence: read
- severity: medium
- fix: site/src/live/guides/in-order.ts
- size: function
- cause: opacity hides the badge visually while leaving its text in the accessibility tree
- confidence: sure

## The report's live badge has insufficient text contrast in the light theme
- where: site/src/styles/guide-in-order.css:50 (.in-order-badge)
- scenario: Click Data loaded in the light theme → the 0.7rem badge uses #edeff2 text on #2c8a57, about 3.7:1 contrast at full opacity. The small status label needs at least 4.5:1.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the paper foreground and green badge fill have insufficient luminance contrast
- confidence: sure

## Forced colors leave the scrubbing guide's hop buttons invisible
- where: site/src/styles/guide-scrubbing.css:29 (.scrub-dot)
- scenario: Run the scrubbing guide under Windows High Contrast → the empty, borderless buttons lose their blue fill and blend into the stage, while the dashed, noninteractive future ghosts retain a border. The buttons should remain distinguishable from the ghosts and the stage.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the buttons rely on a forced background color and have no visible outline at rest
- confidence: likely

## Forced colors erase the patch-library lamp animations
- where: site/src/styles/guide-patch-library.css:14 (.glow-lamp)
- scenario: Move the pointer across the patch-library lamp demo under Windows High Contrast → the circles retain their borders but all tint and glow changes disappear, so the demo no longer shows the patches responding. The lamps should retain a visible indication of their changing state.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the lamp output is drawn entirely through a forced background color and a suppressed box shadow
- confidence: sure

## Forced colors hide the moving subjects in the crossfade example
- where: site/src/styles/live.css:33 (.live .dot)
- scenario: Run the crossfade example under Windows High Contrast → the empty dot elements have no borders and their fill is replaced by the same system background as the stage. The dots disappear, so switching voices does not show the crossfade.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: empty subjects depend on authored background color for their full visible shape
- confidence: sure

## Forced colors hide which lamp the debugging guide will hop
- where: site/src/styles/guide-debugging.css:23 (.debug-lamp[aria-pressed='true'])
- scenario: In Windows High Contrast, select a lamp and then move focus to Hop → the pressed lamp has the same system border color as the others, leaving no visible indication of which lamp Hop targets.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: selection is distinguished only by an authored border color
- confidence: sure

## Files read

site/src/styles/explainer.css
site/src/styles/glyph.css
site/src/styles/guide-debugging.css
site/src/styles/guide-in-order.css
site/src/styles/guide-patch-library.css
site/src/styles/guide-react.css
site/src/styles/guide-scrubbing.css
site/src/styles/guide-three.css
site/src/styles/live.css
site/src/styles/timeline.css

<!-- done: 9 findings, files read: 10 -->
