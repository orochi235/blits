## The home explainer ledger exceeds a narrow viewport
- where: site/src/styles/explainer.css:83 (.ledger .num)
- scenario: Open the home explainer at a 320px viewport with all three voices enabled. The checkbox and voice name, Weight, Gain, Lift, and the seven-character Color value all contribute unbreakable widths. Together with five columns of cell padding they exceed the available 288px, so the ledger extends beyond the viewport instead of fitting or scrolling within the explainer.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Ledger.tsx if a scroll wrapper is used
- size: function
- cause: unbreakable table columns without a local overflow container
- confidence: likely

## Turning a voice off also dims the control needed to turn it back on
- where: site/src/styles/explainer.css:101 (.ledger tr.gone)
- scenario: Uncheck Pulse in the home explainer and tab back to its checkbox. The 40% row opacity applies to the still-interactive checkbox, its focus outline, and its label. In the light theme the label blends to about #9a9ea4 on #edeff2, roughly 2.3:1. The control and its focus indicator should stay legible while the voice is off.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inactive voice styling applied to the entire interactive row
- confidence: sure

## The report card exposes its Live badge before data arrives
- where: site/src/styles/guide-in-order.css:52 (.live .in-order-badge)
- scenario: Enter the Effects in order demo with a screen reader before pressing Data loaded, or scrub back before the loaded event. The badge already contains “live” and stays in the accessibility tree at opacity zero, so it can be read before the corresponding cue. Its exposed state should follow the displayed state.
- evidence: read
- severity: low
- fix: site/src/live/guides/in-order.ts
- size: line
- cause: opacity hides pixels while leaving badge text exposed
- confidence: sure

## The live badge text has insufficient contrast in the light theme
- where: site/src/styles/guide-in-order.css:50 (.live .in-order-badge)
- scenario: Press Data loaded in the light theme and let the badge finish its fade. Its small “LIVE” text uses #edeff2 on #2c8a57, about 3.7:1 even at full opacity. Small text needs 4.5:1 for normal reading contrast.
- evidence: read
- severity: low
- fix:
- size: line
- cause: small badge text uses a low-contrast palette pair
- confidence: sure

## The timeline consumes vertical page-scroll gestures
- where: site/src/styles/timeline.css:13 (.timeline)
- scenario: On a touch screen, start a vertical swipe over the expanded home explainer tracks. The browser cannot scroll the page from that gesture, and Timeline captures the pointer and seeks during the swipe. Vertical gestures should remain available for page navigation while horizontal drags scrub.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Timeline.tsx for touch gesture handling before seeking
- size: function
- cause: all native touch gestures disabled on a horizontal slider
- confidence: sure

## The playhead disappears in forced-colors mode
- where: site/src/styles/timeline.css:100 (.timeline-head)
- scenario: Open an explainer under Windows High Contrast and scrub the timeline. Forced colors remaps the playhead and track backgrounds to the same canvas color and removes the playhead's shadow. The moving position marker should remain distinct from the track.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: playhead relies on author colors and a box shadow
- confidence: sure

## Scrubbing guide buttons lose their visible dot in forced-colors mode
- where: site/src/styles/guide-scrubbing.css:29 (.live .scrub-dot)
- scenario: Open the scrubbing guide in a Windows High Contrast theme with matching ButtonFace and Canvas colors. The unlabeled-in-pixels, borderless hop buttons blend into the stage as their backgrounds are forced to ButtonFace, while the bordered dashed ghosts remain visible. The current dots must remain visible so readers can distinguish and operate them.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: button shape indicated only by a forced background color
- confidence: sure

## The debugging guide loses the selected lamp indicator in forced-colors mode
- where: site/src/styles/guide-debugging.css:22 (.live .debug-lamp[aria-pressed='true'])
- scenario: In Windows High Contrast, select lamp C and then use Hop. The selected lamp's border is remapped to the same system button border color as every other lamp. Sighted users cannot tell which lamp Hop will affect, although the pressed attribute changes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: selection distinguished solely by author border color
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

<!-- done: 8 findings, files read: 10 -->
