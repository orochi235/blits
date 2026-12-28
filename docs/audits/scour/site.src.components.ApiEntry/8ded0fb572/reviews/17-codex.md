## Clicking the search field after a failed search cannot retry the same query
- where: site/src/components/Search.astro:61 (run)
- scenario: Keep focus in the search field when a temporary error loading Pagefind produces “Search is unavailable. Try again.” Then click the field to retry the same search. The failure leaves the text in the deduplication state, so the click handler returns before using the fresh import URL. The same query should be retried once the request has failed.
- evidence: read
- severity: low
- size: function
- cause: failed query retained as active
- confidence: sure

## The sticky export filter can cover a focused export link
- where: site/src/components/ApiIndex.astro:8 (export index controls)
- scenario: On a desktop reference page, scroll the export index well into the list, focus a visible export, and Shift+Tab toward earlier exports. Links can receive focus within the scrollport but underneath the sticky filter and sort buttons. Browser focus scrolling uses the scrollport edge there, so the focused link and its outline can stay covered. The index should keep keyboard-focused links below the controls.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css
- size: function
- cause: sticky controls occupy the focus scrolling area
- confidence: likely

## Mobile rail footer links can overlap the search results
- where: site/src/components/Rail.astro:154 (rail stacking styles)
- scenario: On a narrow viewport, open a long list of search results from a short rail, such as Home. The absolute results panel can extend over the GitHub and npm links. The search wrapper and footer share stacking level 1, so the later footer paints over the panel and can take taps meant for results in the same area. The open results should paint and receive taps above the rail links.
- evidence: read
- severity: low
- size: line
- cause: search popup trapped below later footer stacking context
- confidence: likely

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
<!-- done: 3 findings, files read: 10 -->
