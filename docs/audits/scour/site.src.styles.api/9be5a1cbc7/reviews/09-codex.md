## Blend mode labels spill into adjacent picker buttons
- where: site/src/styles/examples.css:177 (.live .picker-strip)
- scenario: Open the blend-mode picker at a 360px viewport. The strip has about 296px after page and picker padding, so it puts three tiles of about 93px on a row. Labels such as “darkerColor · ordered” are wider than the space inside their buttons at the declared font size. The fixed minimum track size and nowrap button text let labels run beyond their own buttons into the next tile or the clipped stage edge. Each label should stay inside its own tile as the strip narrows.
- evidence: read
- severity: medium
- fix: site/src/styles/examples.css
- size: line
- cause: track sizing ignores unbreakable label width
- confidence: likely

## The reference filter can cover the focused export link
- where: site/src/styles/api.css:200 (.api-index-controls)
- scenario: Scroll the export index until several links have passed behind the pinned filter and order buttons. Focus the first fully visible export link and press Shift+Tab. The preceding link can be entirely under the opaque controls while still inside the index's scrollport. The browser's normal focus scrolling can leave it there, so the reader cannot see which export Enter will open.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css
- size: function
- cause: sticky controls occlude the focus scrollport
- confidence: likely

## The frame-loop rate slider can jump rows after a panel seek
- where: site/src/styles/guide-frame-loop.css:2 (.live .grid-rate)
- scenario: On a phone-width layout where the rate label, slider and one readout just fit, change the rate and use the debug panel to seek one clock back before that change. The guide deliberately displays both restored rates when they differ, for example “1.00× 2.00×”. The readout grows beyond its 5ch reservation, and the wrapping control row can move the readout onto another line. When the clocks agree again, it jumps back. The guide's rate control should reserve room for its two-clock readout too.
- evidence: read
- severity: low
- fix: site/src/styles/guide-frame-loop.css
- size: line
- cause: width reservation assumes one clock rate
- confidence: likely

## The physics canvas clips most of its keyboard focus indicator
- where: site/src/styles/examples.css:47 (.live .physics)
- scenario: Start the physics guide demo and Tab to its “Send a gust” canvas. The focus outline is drawn outside the full-width canvas, which also ends at the bottom of the overflow-hidden stage. The stage cuts off its left, right and bottom edges, leaving only the top edge to identify the focused canvas. An inset indicator would remain visible around the target.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: line
- cause: outward outline on a control flush with its clipping ancestor
- confidence: sure

## Files read

site/src/styles/api.css
site/src/styles/examples.css
site/src/styles/guide-frame-loop.css
site/src/styles/site.css
site/src/styles/timeline.css

<!-- done: 4 findings, files read: 5 -->
