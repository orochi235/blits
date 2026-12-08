## The Inks comparison clips its outer columns on phones
- where: site/src/styles/examples.css:102 (.live .inks)
- scenario: Open the Inks example at a 320 px viewport. The two 96 px swatch tracks, two 24 px gaps, 32 px padding, and the unbreakable color() label need more than the 288 px stage. Centering the grid and clipping the stage can cut the row labels and outer content, instead of fitting the full comparison on screen.
- evidence: read
- severity: medium
- fix: site/src/styles/examples.css
- size: line
- cause: fixed swatch tracks at narrow widths
- confidence: sure

## Light-theme API literals and types use low-contrast syntax colors
- where: site/src/styles/api.css:81 (.tk-type, .tk-ref, .tk-lit)
- scenario: Read a reference signature in light mode. Green type text and ochre literals appear on the light code panel at roughly 3.4:1 and 2.8:1 contrast respectively, below 4.5:1 for the small signature text. Linked types use the same green, so the type links are affected too.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css, site/src/styles/site.css
- size: line
- cause: mid-light accent colors reused for small code text
- confidence: sure

## Long demo readouts are cut off on narrow screens
- where: site/src/styles/rig.css:94 (.live .rig-read)
- scenario: Open the In Order guide or Retheme example at 320 px and run the demo. The one-line budget/length/over/skipped or Publish/lightness readout exceeds the stage width. The CSS preserves the whole line as an unbreakable run and the stage clips the trailing values instead of letting them wrap.
- evidence: read
- severity: medium
- fix: site/src/styles/rig.css
- size: line
- cause: preformatted readout without wrapping or scrolling
- confidence: sure

## Stack Order chip letters have low contrast against their fills
- where: site/src/styles/rig.css:74 (.live .rig-chip)
- scenario: Read the small A and B labels in the Stack Order demo. White text on the orange and teal fills has about 2.5:1 and 2.5:1 contrast respectively, below 4.5:1 for the 0.8rem labels used to identify the order.
- evidence: read
- severity: low
- fix: site/src/styles/rig.css
- size: line
- cause: fixed white foreground on light fills
- confidence: sure

## The status-light guide clips query controls when text is enlarged on a phone
- where: site/src/styles/guide-status-lights.css:8 (.live .status-row)
- scenario: Open the guide at 320 px and enlarge the default text size from 16 px to 20 px. With an active query, the lamp and label tracks and three gaps alone take 170 px. The unbreakable fetching token and Fetch button add over 130 px in a 248 px inner stage. The grid overflows into the stage's clipped area, where the Fetch control can become obscured or unclickable.
- evidence: read
- severity: medium
- fix: site/src/styles/guide-status-lights.css
- size: line
- cause: fixed four-column layout with no narrow-width fallback
- confidence: sure

## The reference sort buttons clip their keyboard focus indicator
- where: site/src/styles/api.css:176 (.api-order)
- scenario: Tab from the reference filter to By concept and A–Z. The buttons sit flush against their wrapper, which clips the outward focus outline at the top, bottom, and outer edge. The focused button loses most of its ring and retains only the segment next to the other button.
- evidence: read
- severity: low
- fix: site/src/styles/api.css
- size: line
- cause: a clipping wrapper around edge-aligned focusable buttons
- confidence: sure

## Wide documentation tables push the entire page wider than the viewport
- where: site/src/styles/site.css:177 (.page table)
- scenario: Open the Engine page on a 320 px phone and reach its five-column example benchmark. Even the minimum column widths from words such as threshold, Subjects, drawing, and plus the cell padding exceed the 288 px content area. The table has no local overflow container, so reading its last columns requires scrolling the entire document sideways.
- evidence: read
- severity: medium
- fix: site/src/styles/site.css
- size: line
- cause: intrinsic table minimum width escapes page layout
- confidence: sure

## Light-theme API badges obscure the export kind
- where: site/src/styles/api.css:38 (.api-badge)
- scenario: Scan the reference index in light mode for constants or interfaces. The C and I are rendered at 0.62rem in the light paper color on ochre and green fills. Both combinations fall below 4.5:1 contrast, making the letters that distinguish the export kinds difficult to read.
- evidence: read
- severity: low
- fix: site/src/styles/api.css
- size: line
- cause: shared light foreground on mid-light badge fills
- confidence: sure

## Files read
site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-status-lights.css
site/src/styles/rig.css
site/src/styles/site.css

<!-- done: 8 findings, files read: 5 -->
