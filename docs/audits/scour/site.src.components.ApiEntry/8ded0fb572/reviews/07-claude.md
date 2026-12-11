## The reference index shows empty "Time" and "Role" groups on load, which vanish once the filter or order runs
- where: site/src/components/ApiIndex.astro:13 (word groups markup), :37 (apply)
- scenario: no export carries `@category time` or `@category role` (grep over `src/` finds none), so `entriesFor('time')` and `entriesFor('role')` are empty. The index still renders a `<div class="api-index-group">` with an `<h2>Time</h2>` / `<h2>Role</h2>` and an empty `<ul>` for each, and nothing hides them at load (`apply` is not run unless A–Z is stored). Typing in the filter and clearing it, or toggling A–Z and back to By concept, runs `apply('')`, which hides every group with no visible `li` — so the same empty filter shows the headings on first load and hides them afterward. `ApiEntries` answers the same question the other way (`list.length > 0 &&` renders nothing), so the body has no Time/Role section while the index lists them.
- evidence: read
- severity: medium
- size: line
- cause: empty groups not skipped at render; two paths decide visibility of an empty word
- confidence: sure

## A filter value the browser restores on reload or history navigation is shown but not applied
- where: site/src/components/ApiIndex.astro:133 (script tail)
- scenario: type `seek` in the filter, reload the page (Firefox restores form-control values on reload; any browser restoring the input on back without bfcache does the same). The input shows `seek`, but the script only calls `apply(filter.value)` inside `order('az')`; in By concept order it just calls `mark()`, so every entry and index item stays visible under a filter box that claims to be filtering. Should run `apply(filter.value)` once at startup (or set `autocomplete="off"`).
- evidence: read
- severity: low
- size: line
- cause: startup never applies the input's initial value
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
