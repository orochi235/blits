## The active-export marker can scroll the filter and ordering controls out of reach
- where: site/src/components/ApiIndex.astro:130 (mark)
- scenario: Follow an index link near the end of the reference, such as an Engine export, on a desktop viewport where the list overflows. As the body scrolls, the marker scrolls the whole index to the active link. The filter and ordering buttons scroll off with the links, so reaching them requires scrolling the index back up even though its column is pinned.
- evidence: read
- severity: low
- fix: site/src/styles/api.css
- size: design
- cause: controls share the list's programmatic scroll container
- confidence: sure

## A dismissed search cannot be reopened with the unchanged query
- where: site/src/components/Search.astro:53 (focus and input listeners)
- scenario: Search the built site for `mix`, click the page outside the results, then click the search input again. The input still displays `mix` but the results stay hidden until the query is edited. Refocusing the field should restore the results for the displayed query.
- evidence: read
- severity: low
- fix: site/src/components/Search.astro
- size: function
- cause: outside dismissal preserves the query, but only edits request results
- confidence: sure

## The reference cannot mark its final export as current on a tall viewport
- where: site/src/components/ApiIndex.astro:120 (mark)
- scenario: Use A–Z order on a 900 px tall desktop viewport, then follow the index link to `Widen`, the final, short entry. The browser clamps the fragment scroll at the bottom of the page, leaving the entry's top well below 80 px. The index keeps an earlier export marked current even though the reader followed the final entry and can see it in full.
- evidence: read
- severity: low
- fix: site/src/components/ApiIndex.astro
- size: function
- cause: fixed activation threshold ignores the end of the scroll range
- confidence: sure

## The desktop search results can sit behind demo controls
- where: site/src/components/Rail.astro:73 (desktop rail styles)
- scenario: On the Mix concept page at desktop width, scroll until the explainer's play button is near the top of the viewport, then search for `mix` from the pinned rail. The results panel extends over the demo, but its z-index is confined by the sticky rail's stacking context. The play button's z-index of 1 in the main content puts it above the panel, where it paints over results and can receive clicks on the overlap.
- evidence: read
- severity: low
- fix: site/src/components/Rail.astro
- size: line
- cause: sticky rail has no stacking order above page controls
- confidence: sure

## Layer mode names link to unrelated functions
- where: site/src/components/Parts.astro:24 (parts renderer)
- scenario: In the Channel API section, read the `LAYER` or `layered` description. The code spans `mix` and `add` describe compositing modes, but the renderer links them to the `mix` constructor and the `add` color blend function. The modes should read as literals or link to the documentation that defines them.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/layerfold.ts
- size: line
- cause: literal mode names collide with export names
- confidence: sure

## The version link omits current-page state on the changelog
- where: site/src/components/Rail.astro:19 (version link)
- scenario: Open the changelog by following the version number in the rail. The destination has no link marked as current in the Pages navigation because the version link skips the same current-page check used by the other internal links.
- evidence: read
- severity: low
- fix: site/src/components/Rail.astro
- size: line
- cause: version link omits the shared current-page check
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
