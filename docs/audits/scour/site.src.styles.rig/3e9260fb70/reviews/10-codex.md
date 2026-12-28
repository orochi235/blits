## The scrubbing guide hides the projected marker when it coincides with the current dot
- where: site/src/styles/guide-scrubbing.css:36 (`.live .scrub-ghost`)
- scenario: Scrub the idle bob to a point where a dot is at the same height 500 ms later. The dashed marker and the solid button occupy the same 24 px circle, and the button is painted over the entire marker because it comes later in the DOM. The guide should show both positions even when they agree.
- evidence: read
- severity: medium
- fix: site/src/styles/guide-scrubbing.css
- size: line
- cause: overlapping markers painted in DOM order
- confidence: sure

## The seventh scrub dot is clipped at the site's narrow reflow width
- where: site/src/styles/guide-scrubbing.css:18 (`.live .scrub-column`)
- scenario: At a 200 CSS px viewport, the page leaves 168 px for the stage and the demo uses 32 px for horizontal padding. The seven inflexible 24 px columns alone use 168 px. The grid track extends past the usable width and the stage clips the last button, so the whole row of hop targets is no longer visible.
- evidence: read
- severity: low
- fix: site/src/styles/guide-scrubbing.css
- size: function
- cause: single row of fixed-width columns
- confidence: sure

## Keyboard focus freezes the debugging lamp's visible glow in forced colors
- where: site/src/styles/guide-debugging.css:47 (`.live .debug-lamp:focus-visible`)
- scenario: In forced colors, Tab to a debugging lamp while its idle glow is running. Its background mix is suppressed by forced-color adjustment, and the focus rule replaces the only remaining glow cue, the outline whose width tracks `--glow`, with a fixed 2 px outline. The focused lamp should continue to show the changing glow alongside its focus indicator.
- evidence: read
- severity: low
- fix: site/src/styles/guide-debugging.css
- size: function
- cause: focus and glow share one outline
- confidence: sure

## The focus-loss hint can cover the live demo on a narrow viewport
- where: site/src/styles/live.css:63 (`.stage-controls`)
- scenario: Open Stack order at the 200 CSS px viewport used by the site's checks, run the demo, then move focus to another window. Pause and Run again cannot shrink. The remaining space forces “Paused — focus to resume” to break across several lines, but the absolutely positioned row reserves no extra stage space. The hint spills into the comparison and can sit over its content instead of fitting in the controls area.
- evidence: read
- severity: medium
- fix: site/src/styles/live.css, site/src/styles/rig.css
- size: function
- cause: wrapping hint inside an absolute row over a fixed-height clearance
- confidence: sure

## The explainer transport overflows at narrow reflow widths
- where: site/src/styles/explainer.css:23 (`.explainer-transport`)
- scenario: At a 200 CSS px viewport the explainer is 168 px wide. With the default Boomerang mode, the min-content widths of the two buttons (including their padding), the two gaps, and the 7ch unbreakable time readout exceed the available width. The transport extends outside the explainer and can require horizontal scrolling to read the time.
- evidence: read
- severity: low
- fix: site/src/styles/explainer.css
- size: line
- cause: non-wrapping transport row
- confidence: sure

## The retheme preview clips its action labels at narrow reflow widths
- where: site/src/styles/rig.css:158 (`.live .mock-row`)
- scenario: At a 200 CSS px viewport the mock has about 105 px of inner body width after page, rig, card, and body spacing. Publish and Preview together need more than that even before their text is counted in full, because each has 1.6rem of horizontal padding. The row cannot wrap and the mock clips the trailing action instead of displaying both labels.
- evidence: read
- severity: low
- fix: site/src/styles/rig.css
- size: line
- cause: non-wrapping actions inside an overflow-hidden mock
- confidence: sure

## Query names overlap status text in the compressed status grid
- where: site/src/styles/guide-status-lights.css:10 (`.live .status-row`)
- scenario: At a 200 CSS px viewport, fetch builds. The rig leaves 136 px for the row. The lamp, gaps, Fetch button, and min-content width of the fetching status use almost all or more than that width, leaving the name track too narrow for “builds”. The unbreakable name paints into the neighboring state instead of remaining distinct.
- evidence: read
- severity: low
- fix: site/src/styles/guide-status-lights.css
- size: function
- cause: query name track can shrink below the name while other columns retain their minimums
- confidence: sure

## Forced colors erase the explainer ledger's voice color keys
- where: site/src/styles/explainer.css:116 (`.swatch`)
- scenario: Turn on forced colors and open a voice ledger with differently colored voices. Each empty swatch gets its identity solely from a forced background color, so the swatches become uniform or disappear and can no longer serve as keys to the explainer drawing.
- evidence: read
- severity: low
- fix: site/src/styles/explainer.css
- size: line
- cause: color-only swatches inherit forced background replacement
- confidence: sure

## The React guide clips its render counters at narrow reflow widths
- where: site/src/styles/guide-react.css:31 (`.live .react-counts`)
- scenario: Open the React demo at a 200 CSS px viewport. The counter row gets 136 px after horizontal padding. The minimum widths of both number spans, both anonymous text items, and three gaps exceed that space. The centered flex row spills into the stage edges and can clip the labels or counts instead of showing both statistics.
- evidence: read
- severity: low
- fix: site/src/styles/guide-react.css, site/src/live/guides/react.ts
- size: function
- cause: two label-value pairs share one unwrappable row
- confidence: likely

## The Effects in order heading pushes its Live badge out of the card
- where: site/src/styles/guide-in-order.css:13 (`.live .in-order-head`)
- scenario: At a 200 CSS px viewport, run Effects in order until the heading appears and press Data loaded. The card's inner width is about 94 px. The unbreakable word “Quarterly”, the 1rem gap, and the badge's minimum width cannot fit together. The badge is pushed outside the card instead of appearing beside or below the heading within it.
- evidence: read
- severity: low
- fix: site/src/styles/guide-in-order.css
- size: line
- cause: heading and badge cannot wrap onto separate rows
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

<!-- done: 10 findings, files read: 10 -->
