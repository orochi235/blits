## Clicking outside search leaves a query that cannot be reopened by focusing the box
- where: site/src/components/Search.astro:103 (document click handler)
- scenario: Search for `mix`, click the page outside the results, then click back into the search field → the field still shows `mix`, but the results stay hidden until the text changes. Refocusing should restore results for the visible query.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro
- size: function
- cause: dismissal preserves the query while results are populated only on input
- confidence: sure

## The desktop reference index can intercept clicks on site search results
- where: site/src/components/Rail.astro:73 (.rail)
- scenario: At desktop width on Reference, enter a query in the site search → the fixed results extend over the export index. The sticky rail creates a stacking context below the later sticky export index, so export links or controls can paint over the results and receive clicks meant for them. The popup should receive clicks across its visible area.
- evidence: read
- severity: medium
- fix: site/src/components/Rail.astro
- size: line
- cause: the popup's z-index is confined to a lower stacking context
- confidence: sure

## Development search repeatedly imports an index that the dev server does not build
- where: site/src/components/Search.astro:28 (load)
- scenario: Open the Astro dev server and type a query with pauses between keystrokes → focus and successive edits request nonexistent Pagefind modules under fresh URLs. The development help is known in advance and can be displayed without failing requests or accumulating failed module-cache entries.
- evidence: read
- severity: low
- fix: site/src/components/Search.astro
- size: function
- cause: the development check runs only after a failed dynamic import
- confidence: sure

## The version link omits the current-page state on Changelog
- where: site/src/components/Rail.astro:19 (version link)
- scenario: Open Changelog from the rail → the text link in the page list is marked current, but the version link to the same page omits the current-page state that the rail applies to its other page links, including the home mark.
- evidence: read
- severity: low
- fix: site/src/components/Rail.astro
- size: line
- cause: version link bypasses the rail's current-page helper
- confidence: sure

## An encoded fragment cannot reveal a filtered export
- where: site/src/components/ApiIndex.astro:48 (reveal)
- scenario: Filter Reference to `patch`, then navigate within that page to `#api-%4Dix`, for example by editing the address bar → the browser fragment denotes `api-Mix`, but the reveal handler searches for the literal percent escapes. Mix stays hidden instead of being revealed and scrolled into view.
- evidence: read
- severity: low
- fix: site/src/components/ApiIndex.astro
- size: function
- cause: URL fragment compared to a DOM ID without decoding
- confidence: sure

## Updating the active export can scroll the focused filter out of view
- where: site/src/components/ApiIndex.astro:130 (mark)
- scenario: At desktop width, scroll deep into Reference, press `/` to focus the filter, and enter a broad query that changes the active export while leaving many matches → applying the query can move the index's scroll position to center a distant link and hide the focused filter above the viewport. The input should stay visible while the reader edits it.
- evidence: read
- severity: medium
- fix: site/src/components/ApiIndex.astro
- size: function
- cause: active-link auto-scroll runs even while the filter has focus
- confidence: sure

## Escape can erase a search while the input method is composing text
- where: site/src/components/Search.astro:96 (search keydown handler)
- scenario: During Japanese or Chinese composition in the site search, press Escape to cancel the active composition → when the browser delivers a composing Escape keydown, the handler prevents the default and clears the entire search field. The export filter also clears its text on a composing Escape. The composition should get Escape before either field uses it as a clear shortcut.
- evidence: read
- severity: medium
- fix: site/src/components/Search.astro, site/src/components/ApiIndex.astro
- size: line
- cause: Escape handlers ignore the composition state of keyboard events
- confidence: likely

## Member and parameter tables omit the names as row headers
- where: site/src/components/Rows.astro:24 (row name cell)
- scenario: In the Mix member table, navigate down the type or description column with a screen reader's table commands → the method name is an ordinary data cell and therefore is unavailable as the row header when the reader moves between methods. The name should identify the row as the reader navigates its type and description.
- evidence: read
- severity: low
- fix: site/src/components/Rows.astro, site/src/styles/api.css
- size: function
- cause: name cells use td with no row-header association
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

<!-- done: 8 findings, files read: 10 -->
