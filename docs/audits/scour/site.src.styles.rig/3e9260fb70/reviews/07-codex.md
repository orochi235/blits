## Explainer transport overflows the page at 200% text size
- where: site/src/styles/explainer.css:23 (.explainer-transport)
- scenario: Open an explainer with its default Boomerang repeat mode on a 320 CSS-pixel viewport and enlarge the browser's default text size from 16px to 32px → the tracks button, the unbreakable “Boomerang” label and its button padding, and the preformatted 7-character time display cannot fit in the page's 256px content width. The single flex row overflows instead of moving controls to a second row.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: nonwrapping transport with fixed minimum content widths
- confidence: sure

## The React demo clips its render and frame counters at 200% text size
- where: site/src/styles/guide-react.css:31 (.react-counts)
- scenario: Open From React on a 320 CSS-pixel viewport with a 32px browser default font size → “React commits”, “frames drawn”, and the two counters compete for a single flex line. The two counter minima, the longest word in each label, the gaps and the horizontal padding exceed the stage width even if both labels break internally. The centered overflow is clipped by .live-stage, rather than keeping both label-value pairs readable.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react.ts
- size: function
- cause: nonwrapping flex row with separately sized labels and values
- confidence: sure

## The scrubbing guide clips dot buttons at 200% text size
- where: site/src/styles/guide-scrubbing.css:8 (.scrub-dots)
- scenario: Open Scrubbing and reading ahead at 320 CSS pixels with a 32px browser default font size → the seven nonshrinking 1.5rem columns alone need 336px, and the stage is 256px wide before its demo padding. Reducing the gap to zero still leaves dot buttons clipped by the stage, so some hops cannot be triggered by clicking the corresponding dot.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed column widths with gap-only scaling
- confidence: sure

## The scrubbing guide draws enabled and disabled dots identically in forced colors
- where: site/src/styles/guide-scrubbing.css:53 (.live .scrub-dot)
- scenario: Enable forced colors, hold the demo in the debug panel, and seek back into recorded history → the guide sets each hop button's disabled property, but the forced-colors rule opts out of the browser's disabled palette and always paints an opaque ButtonText circle with a pointer cursor. The same dots still look clickable when a click can no longer cue a hop.
- evidence: read
- severity: low
- fix:
- size: line
- cause: forced-color opt-out without a disabled-state style
- confidence: sure

## Status lights clips Fetch buttons at 200% text size
- where: site/src/styles/guide-status-lights.css:10 (.status-row)
- scenario: Open Status lights from queries at 320 CSS pixels with a 32px browser default font size and let a demo query run → the 35px lamp, the minimum width of “fetching” in the status column, the padded Fetch button and the three gaps already exceed the 192px available inside the rig before the query name is laid out. The stage clips the action at the right instead of placing it where it can be read and clicked.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed four-column grid with content minimums that exceed the available width
- confidence: sure

## Live playback controls overflow the stage at 200% text size
- where: site/src/styles/live.css:55 (.stage-controls)
- scenario: Start a live demo on a 320 CSS-pixel viewport with a 32px browser default font size → both Pause and Run again appear in the 218px-wide control strip. Their glyph, labels and button padding exceed that width, and the absolute row forbids both shrinking and wrapping, so the restart control extends outside the stage and can require horizontal scrolling.
- evidence: read
- severity: medium
- fix: site/src/components/Live.tsx
- size: design
- cause: absolute, single-line controls without layout space for a second row
- confidence: sure

## Retheme clips part of the Preview token at 200% text size
- where: site/src/styles/rig.css:158 (.live .mock-row)
- scenario: Open Retheme at 320 CSS pixels with a 32px browser default font size → after page, rig and card padding, the row containing Publish and Preview has about 132px. The two unbreakable labels and their horizontal padding need over 250px, so the mock's overflow clipping cuts off Preview and its recolored fill instead of letting both tokens remain visible.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mock action row cannot wrap
- confidence: sure

## Effects in order clips its report heading at 200% text size
- where: site/src/styles/guide-in-order.css:12 (.live .in-order-head)
- scenario: Open Effects in order on a 320 CSS-pixel viewport with a 32px browser default font size and let the heading finish typing → the 192px card leaves about 110px inside its border and padding. “Quarterly” alone exceeds that width at 41.6px bold, and the permanently reserved badge and gap take more room. The header overflows the card and the stage cuts off text, even before Data loaded reveals the badge.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbreakable heading shares a nonwrapping row with a reserved badge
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

<!-- done: 8 findings, files read: 10 -->
