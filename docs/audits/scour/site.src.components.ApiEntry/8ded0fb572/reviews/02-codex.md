## Filtering leaves the reference index pointing to hidden exports
- where: site/src/components/ApiIndex.astro:100 (mark)
- scenario: Filter to an export other than the first while at the top of the reference. The current marker can stay on the old hidden link because filtering does not call mark, and even after a scroll, the fallback selects the first entry whether or not it matches. With zero matches, the marker should clear.
- evidence: read
- severity: low
- fix:
- size: function
- cause: scroll-only marker refresh and unfiltered fallback
- confidence: sure

## Reference links can target entries the export filter has hidden
- where: site/src/components/ApiIndex.astro:35 (apply)
- scenario: Filter the reference to Mix, then follow the linked VoiceSpec type in the Mix.cue row. Its fragment changes, but the VoiceSpec article and its section are hidden, so the browser cannot scroll to it. Following an API link should reveal its target.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: filter state ignores fragment navigation
- confidence: sure

## Fenced examples with common language tags leak the tag into the code
- where: site/src/components/Doc.astro:13 (code)
- scenario: A TypeDoc code part containing a fenced example tagged c++ or shell-session renders with ++ or -session at the beginning of the code. The replace pattern consumes only the word-character prefix of the opening fence's info string.
- evidence: read
- severity: low
- fix:
- size: line
- cause: partial opening-fence match
- confidence: sure

## Pending searches can overwrite newer results or reopen dismissed results
- where: site/src/components/Search.astro:40 (input listener)
- scenario: On a slow connection, press Escape or click outside while a result's data is loading. The dismissal hides the popup, but completion calls show again. An older query can also overwrite a newer query's already rendered results. The query check runs before the last await and does not track dismissal.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: obsolete requests can still update the UI
- confidence: sure

## A failed search data fetch leaves the previous query's results on screen
- where: site/src/components/Search.astro:47 (input listener)
- scenario: Run a successful query, then change the term while the connection drops before a new result fragment loads. If data() rejects, the async handler rejects and the previous query's results remain visible under the new term with no error status.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: search and result loads have no rejection handling
- confidence: sure

## A transient failure to load search disables it for the rest of the page visit
- where: site/src/components/Search.astro:26 (load)
- scenario: Focus search while offline on the built site, then reconnect and enter a term. The cached promise still resolves to null, and the widget says search requires a built site even though the user is already on one.
- evidence: read
- severity: low
- fix:
- size: function
- cause: failed initialization cached as a permanent result
- confidence: sure

## Mobile search results cover the search field while the query is being edited
- where: site/src/components/Search.astro:132 (mobile results styles)
- scenario: Search for stagger at phone width. The result panel spans the rail's horizontal space and starts 1rem below the viewport top. Several result rows extend it over the search field, hiding the query and intercepting taps intended to edit it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed overlay starts above its input
- confidence: sure

## The OffLane reason list collapses into a single paragraph
- where: site/src/components/Doc.astro:18 (Doc)
- scenario: Open the OffLane reference entry. Its Markdown list of reasons is rendered as a single paragraph with literal hyphens and collapsed newlines, so the eighteen separate reasons run together instead of appearing as list items.
- evidence: read
- severity: low
- fix:
- size: function
- cause: summary blocks are rendered only as paragraphs or fenced code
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
