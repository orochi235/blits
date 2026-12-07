## The reference filter can hide the destination of a visible API link
- where: site/src/components/ApiIndex.astro:35 (apply)
- scenario: Filter to an export such as mix, then follow one of its links to an exported type whose name does not match the filter. The hash changes while the destination article or member remains hidden. The link should reveal and navigate to its destination.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: filter state is independent of fragment navigation
- confidence: sure

## The active export marker can stay on a filtered-out entry
- where: site/src/components/ApiIndex.astro:100 (mark)
- scenario: At the top of the reference, filter to a name other than the first export. The input handler leaves the active marker untouched. Even if a scroll triggers mark, its fallback selects the first unfiltered array element when no visible entry has reached the 80px threshold. The marker should track a visible entry and clear when there are no matches.
- evidence: read
- severity: low
- fix:
- size: function
- cause: filter omits marker refresh and fallback ignores visibility
- confidence: sure

## Search results can return after the user clears or dismisses them
- where: site/src/components/Search.astro:47 (input handler)
- scenario: Clear the search or press Escape after the results have been selected but while result data is still loading. The pending handler calls show with the old query's results and reopens the panel. An outside click during the request can also reopen it. Dismissal should invalidate pending result renders.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: asynchronous renders lack a request and dismissal check
- confidence: sure

## Search leaves stale results visible if fetching a result fails
- where: site/src/components/Search.astro:45 (input handler)
- scenario: Search successfully, then search for another term while a Pagefind index or result file fails to load. A rejection from debouncedSearch or result data escapes the event handler and the panel can continue to show the previous query's results. The failed query should replace those results with a failure state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: error handling covers module loading only
- confidence: sure

## The search panel covers the search input on phones
- where: site/src/components/Search.astro:131 (mobile .results rule)
- scenario: On a phone, search for a term with several hits. The panel spans almost the full viewport width from 1rem below its top and extends over the rail's search field. A tap on the field hits the panel instead, so a reader has to dismiss it before tapping to refine the query.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mobile results retain the desktop panel's fixed top offset
- confidence: sure

## A temporary failure loading Pagefind disables search until reload
- where: site/src/components/Search.astro:25 (load)
- scenario: Focus the search field on a built site during a temporary connection failure and then reconnect. Future queries reuse the promise resolved to null and keep telling the reader to build the site. Search should recover when the built index is reachable again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: failed load promise is cached for the life of the page
- confidence: sure

## The mobile rail hides sibling guide and example links
- where: site/src/components/Rail.astro:261 (mobile .sub rule)
- scenario: Open a guide or example detail page on a phone and try to jump to a sibling. The rail renders the same submenu as on desktop but hides it entirely without an expansion control, so the reader has to return to the index or step through pages using the pager.
- evidence: read
- severity: low
- fix:
- size: function
- cause: responsive rule removes the entire subsection navigation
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

<!-- done: 7 findings, files read: 10 -->
