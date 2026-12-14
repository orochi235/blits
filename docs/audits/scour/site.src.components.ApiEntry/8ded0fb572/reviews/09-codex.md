## Updating the export filter can scroll its focused field out of view
- where: site/src/components/ApiIndex.astro:130 (mark)
- scenario: On desktop, scroll well into the reference body, press / to focus the filter, then enter a broad query that hides the current export but leaves many matches above the next current export. The input handler immediately runs mark, which scrolls the same sidebar containing the focused filter to bring the newly current export into view. The caret remains in the field, but the field can disappear above the sidebar while the reader is typing.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css
- size: function
- cause: scroll tracking and filter controls share a scroll container
- confidence: sure

## The final export can never become current on a tall viewport
- where: site/src/components/ApiIndex.astro:120 (mark)
- scenario: Open the default concept order at desktop width with a 1000px-tall viewport and click the final export, mixer. The browser reaches the bottom before it can place that short entry within 80px of the top. The URL targets mixer and its entry is visible, but the index still marks an earlier export as the current location.
- evidence: read
- severity: medium
- size: function
- cause: scroll tracking ignores the maximum scroll position
- confidence: sure

## The search popup stays open when keyboard focus moves into page navigation
- where: site/src/components/Search.astro:96 (search keydown handler)
- scenario: On a phone-sized viewport with a keyboard, search for stagger, then Tab from the search field through the results to the next rail link. The popup remains open over the surrounding rail because only Escape and an outside pointer click dismiss it. Focus can move to a covered navigation link while the results remain visible.
- evidence: read
- severity: medium
- size: function
- cause: no dismissal when focus leaves the search
- confidence: sure

## Parameter and member tables lack headers for their rows and columns
- where: site/src/components/Rows.astro:20 (Rows)
- scenario: A screen-reader user opens the Mix members table and moves vertically through the documentation column with table navigation. All three cells in each row are data cells, so the reader receives no associated member name or column heading to identify the newly read text. The table's accessible name identifies the table as a whole only.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css
- size: function
- cause: member names and column roles are absent from table semantics
- confidence: sure

## Site search gives screen-reader users no announcement when a query completes
- where: site/src/components/Search.astro:6 (search results region)
- scenario: With a screen reader and focus in the Search field, enter a query that returns no hits or fails because the index is unavailable. The asynchronous handler inserts a message into an ordinary region and leaves focus in the field, so the outcome is not announced. Tab proceeds directly to the next rail link because neither message has a focusable result.
- evidence: read
- severity: medium
- size: function
- cause: asynchronous results have no live status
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

<!-- done: 5 findings, files read: 10 -->
