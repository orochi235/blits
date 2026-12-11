## Filtering the reference leaves a word section's heading showing when one of its hidden entries has a bulleted doc
- where: site/src/components/ApiIndex.astro:39 (apply)
- scenario: On /reference/, type a filter that matches no export in the Mix section (e.g. `glide`). `apply` hides every `.api-entry` in it, then decides whether to hide the section with `group.querySelector('li:not([hidden]), .api-entry:not([hidden])')`. The `li:not([hidden])` half was meant for the index's `<li>`s, but it also matches the `<li>`s that Doc.astro renders for bulleted doc lists. `OffLane` (src/types/outline.ts:84, `@category mix`) has such a list, so its `<li>`s are inside a hidden entry but not hidden themselves, and the "Mix" `<h2>` stays on screen with nothing under it. Expected: the section is hidden like every other word with no match. Only the index groups should be tested for `li`, and `.page .api` sections only for `.api-entry`.
- evidence: read
- severity: medium
- fix: site/src/components/ApiIndex.astro
- size: line
- cause: selector meant for index items also matches doc-list items
- confidence: sure

## A filter value the browser restores on back/reload is shown in the box but not applied
- where: site/src/components/ApiIndex.astro:121 (script init)
- scenario: Type `cue` into the reference filter, follow a link off the page, then press Back with the page out of bfcache (or reload in Firefox, which keeps form values). The browser puts `cue` back into `.api-filter`, but on load the script only calls `order('az')` (when stored) and `mark()`. It never calls `apply(filter.value)`, so every entry shows under a box that says `cue`, until the next keystroke. Expected: run `apply(filter.value)` once at startup.
- evidence: read
- severity: low
- size: line
- cause: initial state not derived from restored input value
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

<!-- done: 2 findings, files read: 10 -->
