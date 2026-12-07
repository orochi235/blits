## Scrubbing dots become narrow ovals on a 320px screen
- where: site/src/styles/guide-scrubbing.css:16 (.live .scrub-column)
- scenario: Open the scrubbing guide at a 320px viewport with the default root font size. Page and demo padding leave 256px for seven 24px columns and six 20px gaps. Flex shrinks each column to about 19px while its height stays 24px, squeezing both the buttons and their ghost rings and reducing the buttons' hit width.
- evidence: read
- severity: low
- fix: site/src/styles/guide-scrubbing.css
- size: line
- cause: fixed gaps combined with shrinkable dot columns
- confidence: sure

## The report badge is exposed to screen readers before the report is live
- where: site/src/styles/guide-in-order.css:52 (.live .in-order-badge)
- scenario: Start the Effects in order demo and read the report with a screen reader before selecting Data loaded. The badge already contains the word “live” and opacity only hides it visually, so assistive technology reports a status the demo has yet to reach. Seeking back before the load repeats the mismatch.
- evidence: read
- severity: low
- fix: site/src/live/guides/in-order.ts
- size: line
- cause: opacity alone controls badge visibility
- confidence: sure

## Forced colors remove the play and pause glyphs
- where: site/src/styles/glyph.css:9 ([data-glyph]::before)
- scenario: Open a live demo in Windows High Contrast with browser forced colors active. The play triangle's background is forced to the button background color and the pause gradient is suppressed, so neither glyph is visible alongside its text.
- evidence: read
- severity: low
- fix: site/src/styles/glyph.css
- size: line
- cause: glyphs drawn only with forced backgrounds
- confidence: likely

## The home explainer ledger overflows a narrow page
- where: site/src/styles/explainer.css:83 (.ledger .num)
- scenario: Open the home explainer with Tint enabled at a 320px viewport. The ledger has 288px of page width, but its five columns must fit the checkbox, swatch and voice name together, the weight and two fixed-decimal values, a seven-character hex color, and 64px of cell padding. The nonwrapping cells set a minimum table width wider than the figure, so the last column overflows the page rather than remaining readable within the explainer.
- evidence: read
- severity: medium
- fix: site/src/styles/explainer.css, site/src/explainers/kit/Ledger.tsx
- size: function
- cause: nonwrapping table minimum width without a scroll container
- confidence: sure

## Expanded timelines intercept vertical page swipes
- where: site/src/styles/timeline.css:13 (.timeline)
- scenario: On a phone, start a vertical swipe over the expanded five-track Mix explainer. Its full-width scrub region prevents native vertical panning and the pointer handlers seek and pause the explainer instead. Readers should be able to scroll past it with a vertical gesture while retaining horizontal scrubbing.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Timeline.tsx
- size: function
- cause: all native touch gestures disabled with immediate pointer-down seeking
- confidence: sure

## Forced colors erase which debug lamp Hop will target
- where: site/src/styles/guide-debugging.css:22 (.live .debug-lamp[aria-pressed='true'])
- scenario: Open the debugging guide in Windows High Contrast with forced colors active and select lamp C. The only persistent visual selection cue is a changed border color. Forced colors use the same system border color for the selected and unselected buttons, so after moving focus to Hop a sighted user cannot identify its target from the lamps.
- evidence: read
- severity: low
- fix: site/src/styles/guide-debugging.css
- size: line
- cause: pressed state distinguished by border color alone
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

<!-- done: 6 findings, files read: 10 -->
