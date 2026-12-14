## Reference scroll tracking can scroll the focused filter out of view
- where: site/src/components/ApiIndex.astro:130 (mark)
- scenario: On desktop Reference, focus the filter with `/` and then scroll the reference body with the mouse wheel over the body. Once a different entry far enough down becomes current, mark scrolls the entire index to bring its link into view. The input keeps keyboard focus but scrolls above the index viewport, so subsequent typing goes into a field the reader cannot see. Automatic link tracking should keep the focused control visible.
- evidence: read
- severity: medium
- fix: site/src/components/ApiIndex.astro, site/src/styles/api.css
- size: function
- cause: the active link and focused filter share the auto-scrolled container
- confidence: sure

## The reference authoring instructions describe a disclosure the entry never renders
- where: site/src/components/ApiEntry.astro:31 (entry documentation rendering)
- scenario: Read an entry with a long doc comment such as OffLane on Reference. The site README says the first sentence appears on its own and the remaining content is behind “more.” The component renders the entire comment inline with no disclosure, including the 19-item OffLane list covered by the site smoke checks.
- evidence: read
- severity: low
- fix: site/README.md
- size: line
- cause: authoring instructions still describe the former summary layout
- confidence: sure

## API table cells have no semantic association with their member names
- where: site/src/components/Rows.astro:24 (row rendering)
- scenario: In a desktop screen reader, navigate a table such as Mix members by column through the type or documentation cells. The corresponding member name is an ordinary data cell, so table navigation has no row header to announce with the cell. Readers need the member name associated with its type and description.
- evidence: read
- severity: low
- fix: site/src/components/Rows.astro, site/src/styles/api.css
- size: line
- cause: row names rendered as data cells
- confidence: sure

## Leaving site search with the keyboard leaves results covering the next navigation links
- where: site/src/components/Search.astro:97 (search dismissal handlers)
- scenario: At a narrow viewport, search for a term with results, then Tab through the results to Get started. Focus has left the entire search widget but the absolutely positioned results still cover the links directly below it. The escape handler is scoped to the search widget, so Escape no longer dismisses the overlay from the focused navigation link. Leaving the widget should dismiss the results and invalidate any outstanding request.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro
- size: function
- cause: dismissal handles outside clicks but not focus leaving the widget
- confidence: sure

## Returning to a dismissed search leaves the retained query without results
- where: site/src/components/Search.astro:53 (search focus handler)
- scenario: Search for Mix, click elsewhere to dismiss the popup, then click back into the field. The field still says Mix but focusing it cannot restore the results, and pressing Enter does nothing. The reader must change the query to get the same results back.
- evidence: read
- severity: low
- fix: site/src/components/Search.astro
- size: function
- cause: refocus only preloads once and searches only run on input changes
- confidence: sure

## The rail disables its logo fallback before the canvas has drawn
- where: site/src/components/Rail.astro:59 (logo startup script)
- scenario: The WebGL logo initializes and schedules its first frame, but the graphics context is lost before that frame draws. The rail has already set `lit`, which hides both static logos. The surrounding catch can only handle synchronous startup failures, so the home link can show a blank canvas with no fallback despite the comment promising a still when the live sign fails.
- evidence: read
- severity: low
- fix: site/src/components/Rail.astro, site/src/live/logo.ts
- size: function
- cause: synchronous setup completion used as a signal that the first frame drew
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

<!-- done: 6 findings, files read: 10 -->
