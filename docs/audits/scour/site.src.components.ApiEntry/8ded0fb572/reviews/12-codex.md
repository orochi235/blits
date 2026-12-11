## Dismissing search strands the current query
- where: site/src/components/Search.astro:47 (dismiss)
- scenario: Search for "mix", click an ordinary paragraph outside the search box, then click back into the box to revisit the hits → the box still says "mix" but the result list stays empty until the query is edited. Refocusing the populated box should reopen its results or rerun the query.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro
- size: function
- cause: dismissal clears results while focus only preloads the module once
- confidence: sure

## The reference index covers desktop site search results
- where: site/src/components/Rail.astro:73 (.rail)
- scenario: On a 1280px-wide Reference page, use the rail search for "mix". The popup starts at 14rem and extends over the export index, whose filter, buttons and links paint and receive clicks above parts of the popup. Search results should stay above the reference index while open.
- evidence: read
- severity: medium
- fix: site/src/components/Rail.astro, site/src/styles/api.css
- size: line
- cause: the rail's sticky stacking context traps the popup beneath the later sticky export index
- confidence: sure

## Filtering can scroll the focused filter out of the index
- where: site/src/components/ApiIndex.astro:130 (mark)
- scenario: On desktop, scroll down Reference to a later concept, press "/" and type a broad filter such as "a". If the active surviving entry changes and its link is below the index viewport, the input handler scrolls the index to that link. The active text field scrolls out of view as the reader is editing it.
- evidence: read
- severity: medium
- fix: site/src/components/ApiIndex.astro, site/src/styles/api.css
- size: function
- cause: scroll tracking moves the same scroll container that holds the focused filter
- confidence: sure

## The site README describes an API summary control the reference no longer renders
- where: site/src/components/ApiEntry.astro:31 (ApiEntry)
- scenario: Follow the site README's description of an entry that shows a first-sentence summary and puts the rest behind "more". Open OffLane on Reference and its full explanation and list are already visible, with no "more" control. The README should describe the full comments readers see.
- evidence: read
- severity: low
- fix: site/README.md
- size: line
- cause: README still describes the previous disclosure UI
- confidence: sure

## Search leaves keyboard focus behind its results popup
- where: site/src/components/Search.astro:96 (search keyboard handling)
- scenario: On a phone-width viewport with a keyboard, search for "mix" and Tab through the results to the next Pages link. The popup stays open over the rail links it overlays. Escape then has no effect because focus has left the search subtree. Moving focus out of the widget should dismiss its popup.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro
- size: function
- cause: dismissal handles pointer clicks and Escape inside the widget but misses focus leaving it
- confidence: sure

## Search gives screen reader users no announcement when a query finishes
- where: site/src/components/Search.astro:6 (search-results region)
- scenario: With a screen reader, enter an unmatched term and leave focus in the search input. The asynchronous "Nothing found." text appears in a plain non-live region, and Tab skips it because it has no focusable content. The result status should be announced while focus stays in the input.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro
- size: function
- cause: asynchronous status is rendered only in a conditional visual popup
- confidence: sure

## Files read
site/src/components/ApiEntries.astro
site/src/components/ApiEntry.astro
site/src/components/ApiIndex.astro
site/src/components/Badge.astro
site/src/components/Doc.astro
site/src/components/Parts.astro
site/src/components/Rail.astro
site/src/components/Rows.astro
site/src/components/Search.astro
site/src/components/Sig.astro

<!-- done: 6 findings, files read: 10 -->

