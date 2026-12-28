## The scrubber clips the first and last hop buttons on a narrow page with enlarged text
- where: site/src/styles/guide-scrubbing.css:17 (.scrub-column)
- scenario: Open the Scrubbing guide at a 320 CSS-pixel viewport with a 32px root font size, as with 200% text enlargement. After page and demo padding the dot row has 192px, but its seven nonshrinking columns require 336px even at zero gap. Centering the row puts the end buttons outside the live stage's clipping edges, where they cannot be seen or clicked. All seven buttons should remain reachable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed nonshrinking dot columns in a clipped stage
- confidence: sure

## The retheme preview clips the Preview action with enlarged text
- where: site/src/styles/rig.css:158 (.mock-row)
- scenario: Open the Retheme example at a 320 CSS-pixel viewport with a 32px root font size. After page, rig, and mock body padding the actions have about 132px. The Publish and Preview spans need about 119px in horizontal padding, borders, and gap alone, plus both labels. The row cannot wrap and the mock hides the overflow, so the preview loses part or all of its second action. Both tokens should remain visible.
- evidence: read
- severity: low
- fix:
- size: line
- cause: nowrap action row inside a clipped mock
- confidence: sure

## Live playback and restart controls overflow their stage at enlarged text sizes
- where: site/src/styles/live.css:68 (.stage-controls .stage-control)
- scenario: At a 320 CSS-pixel viewport with a 40px root font size, run any Live demo that shows Pause and Run again. The controls have 192px across. The two nonshrinking, unbreakable buttons need more than that width for the labels, glyph, padding, and gap. The row extends past the stage and leaves no room for the focus-to-resume hint. The controls should reflow within the stage as text grows.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nonwrapping absolute controls with nonshrinking buttons
- confidence: likely

## The React guide cuts off its render and frame counters with enlarged text
- where: site/src/styles/guide-react.css:31 (.react-counts)
- scenario: Open From React at 320 CSS pixels with a 32px root font size. The caption lays out two anonymous text items and two counter spans in one centered flex line. The counters reserve a combined 11ch, and the words, padding, and three gaps exceed the remaining width even if the label phrases break internally. The surrounding live stage clips the ends of the caption. Both labeled counts should be readable.
- evidence: read
- severity: low
- fix: site/src/live/guides/react.ts
- size: function
- cause: counters and their labels cannot reflow as units
- confidence: sure

## The status demo squeezes query names out of their column at enlarged text sizes
- where: site/src/styles/guide-status-lights.css:8 (.status-row)
- scenario: At 320 CSS pixels with a 32px root font size, click Fetch for builds. During the request the row must fit the light, the unbreakable word fetching, the Fetch button, and the grid gaps in 192px. Those tracks consume the available width before the query name is accounted for. The name track can collapse to zero, so builds runs into the neighboring state text and the right side of the row can be clipped. The query name, state, and Fetch control should remain usable together.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed four-column layout with a collapsible name track
- confidence: sure

## The explainer transport forces its controls past the page edge with enlarged text
- where: site/src/styles/explainer.css:23 (.explainer-transport)
- scenario: Open an explainer at 320 CSS pixels with a 32px root font size and choose Boomerang. Even if Show tracks wraps inside its button, the longest words in the two buttons, their padding, the nonwrapping 7ch time readout, and the two gaps exceed the 256px content width. The transport creates horizontal overflow instead of keeping its controls and time output within the page.
- evidence: read
- severity: low
- fix:
- size: line
- cause: single flex line for controls and nonwrapping time
- confidence: sure

## The rig's minimum slider width can put its track outside the clipping edge
- where: site/src/styles/rig.css:71 (.rig-row input[type='range'])
- scenario: Open Effects in order at 320 CSS pixels with a 40px root font size. Page and rig padding leave 160px for the controls, but the slider has a 320px minimum even on a line by itself. The stage clips part of the range, preventing a pointer user from dragging the thumb to positions on the hidden track. The range should fit the row independently of whether other controls wrap.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: slider minimum can exceed its containing row
- confidence: sure

## The debugging lamp row loses its end buttons on narrow pages with enlarged text
- where: site/src/styles/guide-debugging.css:2 (.debug-lamps)
- scenario: Open the Debugging guide at 320 CSS pixels with a 40px root font size. The rig has 160px inside its padding. The three fixed gaps already need 180px before accounting for the four labeled buttons. The row cannot wrap and the live stage clips the overflowing ends, so some lamp controls are lost. A through D should each remain visible and selectable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed gaps in a nonwrapping lamp row
- confidence: sure

## The ordered-effects report clips its heading and badge on narrow pages with enlarged text
- where: site/src/styles/guide-in-order.css:13 (.in-order-head)
- scenario: Open Effects in order at 320 CSS pixels with a 32px root font size and let the report finish. The padded card has about 110px for the heading row. Quarterly alone, rendered at 1.3rem, needs more than that. The badge and 1rem gap add to the same nonwrapping row, and the live stage clips the overflow. The complete heading and the revealed badge should fit in the visible report.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbreakable heading word in a nonwrapping badge row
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
<!-- done: 9 findings, files read: 10 -->
