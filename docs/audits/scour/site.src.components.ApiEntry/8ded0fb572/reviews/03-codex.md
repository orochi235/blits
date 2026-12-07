## Filtering leaves the reference index pointing at a hidden export
- where: site/src/components/ApiIndex.astro:100 (mark)
- scenario: Near the top of the reference, filter for Mix so the first export is hidden and the first visible result is still below the 80px threshold. The fallback picks the first export in the unfiltered list, so the visible result has no current indicator. With zero matches, the old current indicator is never cleared. Filtering also does not call mark, so these states can persist until the next scroll.
- evidence: read
- severity: low
- size: function
- cause: scroll marker falls back to an unfiltered entry and is not refreshed by filtering
- confidence: sure

## The reference filter shortcut intercepts modified slash keys
- where: site/src/components/ApiIndex.astro:47 (keydown handler)
- scenario: Press Ctrl+/ or Meta+/ with a page link focused. The reference prevents the shortcut's default action and moves focus to the filter even though the advertised shortcut is plain slash.
- evidence: read
- severity: low
- size: line
- cause: shortcut checks the key but ignores modifiers
- confidence: sure

## An explicit documentation link can point back to its own entry
- where: site/src/components/Parts.astro:16 (parts rendering)
- scenario: In Mix documentation, write an explicit `{@link Mix}`. The renderer makes it a link to the Mix anchor on the same page, even though the component's self-anchor rule excludes that anchor. A plain code span naming Mix in the same comment honors the rule.
- evidence: read
- severity: low
- size: line
- cause: explicit links bypass self-anchor suppression
- confidence: sure

## Reference filtering breaks links from visible entries to hidden entries
- where: site/src/components/ApiIndex.astro:35 (apply)
- scenario: Filter the reference to Mix, then follow the VoiceSpec type link in the Mix.cue signature. It points to #api-VoiceSpec on the reference page, but the filter has hidden that entry and its section, so the browser cannot scroll to it. Following the reference link should reveal its destination.
- evidence: read
- severity: medium
- size: function
- cause: same-page link navigation does not reconcile the active filter
- confidence: sure

## Search can render stale results after the query changes or is dismissed
- where: site/src/components/Search.astro:47 (input handler)
- scenario: Type "mix", wait for Pagefind to return result handles, then clear the field, press Escape, or click outside while the result data is still loading. The completed request repopulates the popup. Typing another query can likewise show stale hits until the newer request finishes. With a still-loading Pagefind module, the unavailable message can also reopen after dismissal.
- evidence: read
- severity: medium
- size: function
- cause: pending searches survive dismissal and freshness is checked before the final await
- confidence: sure

## A failed Pagefind data request leaves old results visible
- where: site/src/components/Search.astro:45 (input handler)
- scenario: Search successfully, then type a new query whose index fragment or result data fails to load. A rejected search or result promise escapes the input handler, leaving the previous results on screen under the new query. The failure should replace or clear the previous results and give feedback.
- evidence: read
- severity: medium
- size: function
- cause: asynchronous search and result reads have no error handling
- confidence: likely

## Search results cover the search box on mobile
- where: site/src/components/Search.astro:131 (mobile results styles)
- scenario: On a 390px-wide phone, search for a common term like "mix". The multi-hit popup begins 1rem from the top and spans the same horizontal area as the input farther down the rail, so it covers the search field and its clear control while the results are present. A touch user who dismisses the keyboard cannot tap the input to refine the query without first closing the popup.
- evidence: read
- severity: medium
- size: function
- cause: mobile popup uses a fixed top offset independent of the search field
- confidence: sure

## Escape cannot dismiss search results when a result link has focus
- where: site/src/components/Search.astro:56 (keydown handler)
- scenario: Type a query and Tab into a result link. Press Escape to close the results. The key event bubbles through the results container, but the handler is attached only to the input, so the popup stays open.
- evidence: read
- severity: low
- size: function
- cause: dismissal handler only listens on the input
- confidence: sure

## Parameter fields with the same name produce duplicate reference anchors
- where: site/src/components/Rows.astro:15 (anchor)
- scenario: An exported function documents two inline object parameters, each containing a field called duration. The row generator supplies distinct displayed names such as enter.duration and exit.duration but the same key, duration. Rows emits the same ID for both, and a fragment to that ID always selects the first row.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts
- size: line
- cause: inline parameter field keys omit the parameter name
- confidence: sure

## Fenced documentation displays the fence info string as part of the code
- where: site/src/components/Doc.astro:13 (code)
- scenario: Render a documentation code block opened with three backticks followed by "ts title=example.ts". The replacement consumes only the backticks and "ts", so the rendered code starts with " title=example.ts". The entire opening fence line should be omitted.
- evidence: read
- severity: low
- size: line
- cause: fence removal recognizes only a single word as the info string
- confidence: sure

## The navigation rail does not mark the home link as current
- where: site/src/components/Rail.astro:13 (rail markup)
- scenario: On the home page, navigate the Pages landmark with a screen reader. The brand link points to the current page, but it receives no aria-current value even though the other page links use the rail's current-page check.
- evidence: read
- severity: low
- size: line
- cause: the home anchor omits the current-page helper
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
<!-- done: 11 findings, files read: 10 -->
