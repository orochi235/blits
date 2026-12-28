## Clicking the search field again cannot retry a failed query
- where: site/src/components/Search.astro:61 (run)
- scenario: Search for "mix" while the Pagefind request fails, leave focus in the input, then click the field again after connectivity returns. The unavailable message says to try again, and the click calls run, but the unchanged query returns before Pagefind can retry.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro
- size: function
- cause: failed requests retain the query deduplication key
- confidence: sure

## A failed result fetch discards every successful search hit
- where: site/src/components/Search.astro:79 (run)
- scenario: Search a term with several matches when one hit's Pagefind asset fails to load. Even if the remaining hits load, the popup replaces all of them with "Search is unavailable" instead of showing the hits that loaded.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro
- size: function
- cause: result loading uses an all-or-nothing promise
- confidence: sure

## Clicking a search result can close the popup before the link activates
- where: site/src/components/Search.astro:110 (focusout handler)
- scenario: In Safari on macOS, type a query and click a result while the input is focused. Clicking a link can blur the field without focusing the link, leaving relatedTarget null. The focusout handler removes the results during the pointer press, so the link is gone before the click can navigate.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro
- size: function
- cause: focus departure is treated as an outside interaction before pointer activation
- confidence: likely

## The export filter does not announce when it finds no matches
- where: site/src/components/ApiIndex.astro:27 (api-none)
- scenario: With a screen reader and focus in the export filter, type a name that matches nothing. All entries disappear and the sighted user sees "No export matches." The message is an ordinary paragraph outside the focused field, so a screen reader gets no status announcement.
- evidence: read
- severity: low
- fix: site/src/components/ApiIndex.astro
- size: line
- cause: dynamic filter feedback has no live status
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

<!-- done: 4 findings, files read: 10 -->
