## Dismissing site search leaves a query that refocusing cannot reopen
- where: site/src/components/Search.astro:103 (document click handler)
- scenario: Search for “stagger”, click a heading outside the search, then click back into the search field to inspect the same results. The field still reads “stagger” and the results stay closed until the query is edited. Refocusing a field that kept its query should be enough to reopen it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: outside click discards results without resetting the field or making focus reopen them
- confidence: sure

## Search results stay open when keyboard focus moves out of search
- where: site/src/components/Search.astro:96 (search keydown handler)
- scenario: On a narrow page, search for “stagger” and tab through the results to the first rail link. The popup stays over the navigation and Escape on that link cannot dismiss it. Leaving search with the keyboard should dismiss the popup as clicking outside does.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dismissal only observes clicks and keydown inside search
- confidence: sure

## The reference scroll marker can never reach the last export
- where: site/src/components/ApiIndex.astro:120 (mark)
- scenario: Switch the reference to A–Z on a 900px-tall desktop viewport and click Widen, the last export. Widen has a short signature and summary, and the footer and bottom padding leave too little room beneath it for its top to reach the 80px cutoff. Even at the document's scroll limit, the index keeps marking an earlier export instead of Widen.
- evidence: read
- severity: low
- fix:
- size: function
- cause: no end-of-scroll case for entries below the activation threshold
- confidence: likely

## Search gives screen reader users no result status while they type
- where: site/src/components/Search.astro:6 (results region)
- scenario: With a screen reader focused on the search field, enter a query with no matches. “Nothing found” is inserted into a non-live region without moving focus. Tab skips the message because it has no focusable content. The search should announce the completed empty result while focus stays in the field.
- evidence: read
- severity: low
- fix:
- size: function
- cause: asynchronous statuses have no live announcement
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
