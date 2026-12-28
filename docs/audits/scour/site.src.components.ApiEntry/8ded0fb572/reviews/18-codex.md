## Retrying the same search after a transient failure does nothing
- where: site/src/components/Search.astro:61 (run)
- scenario: Enter a query on the built site while loading the Pagefind module fails, then click the search field again after the connection recovers. The status says to try again, but the unchanged query returns before the loader can use its retry URL. A retry from the field should issue a new request.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: failed query remains marked as already requested
- confidence: sure

## Search result clicks can dismiss the popup before navigation
- where: site/src/components/Search.astro:110 (focusout listener)
- scenario: Type a query and click a result in Safari on macOS, where clicking a link does not give it focus. If focus leaves the input with no related target, the handler clears and hides the result during the press, before the link's click can navigate. A click on a result should navigate even when the browser does not focus links on pointer activation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: popup teardown relies on focus transfer during pointer activation
- confidence: likely

## The global slash shortcut can steal focus during speech navigation
- where: site/src/components/ApiIndex.astro:74 (keydown listener)
- scenario: On Reference, a speech-input reader using a mode that emits ordinary keystrokes can produce a slash while focus is on a link or the page body. The document-level handler moves focus into the export filter. The reader has no way to disable or remap the single-character shortcut, and it is active outside the filter controls.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unrestricted single-character keyboard shortcut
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

<!-- done: 3 findings, files read: 10 -->
