## Search cannot retry an unchanged query after a transient failure
- where: site/src/components/Search.astro:61 (run)
- scenario: Search for `mix` while the search module or a result chunk temporarily fails to load. After connectivity returns, click the input again while it still has focus. The unavailable message stays because the same-query guard skips the retry, even though the message asks the user to try again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: failed query retained as current
- confidence: sure

## Clicking a search result can dismiss it before navigation
- where: site/src/components/Search.astro:110 (focusout handler)
- scenario: With the search field focused and results visible, click a result in a browser that blurs the field without moving focus to the clicked link, such as Safari on macOS. The focusout event has no related target, so the handler removes the result link during the pointer press. The subsequent click cannot follow the link.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: focusout treats a missing focus target as an outside pointer interaction
- confidence: likely

## Site search indexes the reference's export navigation as page content
- where: site/src/components/ApiIndex.astro:7 (Exports navigation)
- scenario: Search the built site for the phrase `No export matches`. The message is present in the static HTML inside the reference's Pagefind body, despite being a hidden filter status. The index also contains a second copy of every export name from the navigation, so results can quote the navigation instead of the corresponding API entry.
- evidence: read
- severity: low
- fix:
- size: line
- cause: export navigation inside the indexed body has no Pagefind ignore marker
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
