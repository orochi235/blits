## Search suppresses retries for the same query after a failure
- where: site/src/components/Search.astro:61 (run)
- scenario: Search for `mix` while the built site's search module or a result request temporarily fails. The failure note says to try again, but clicking the field or editing only trailing whitespace calls run with the same trimmed query and exits before making another request. The failure message should allow that query to be retried.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: failed query retained as the deduplication key
- confidence: sure

## Restored reference filters can hide the destination of a fragment navigation
- where: site/src/components/ApiIndex.astro:156 (pageshow handler)
- scenario: Filter the reference to `mix`, then follow a link from another page to the reference's `#api-channel` in a navigation where the browser restores the reference search field. The initial apply or pageshow apply hides the target. Fragment recovery only runs on clicks in the current document or on hashchange, so the restored filter can leave the requested entry hidden when the document loads.
- evidence: read
- severity: low
- fix:
- size: function
- cause: restored filter applied without checking the navigation target
- confidence: likely

## Reverse tabbing can focus export links underneath the sticky filter
- where: site/src/components/ApiIndex.astro:141 (mark)
- scenario: On the reference page, scroll the export index down and Shift+Tab from a visible export through earlier links. Native focus scrolling uses the index's scrollport and can bring the focused link just to its top, underneath the opaque sticky filter and order buttons. The script compensates for that overlay only for the link marked current by page scrolling, so the keyboard focus can be out of sight.
- evidence: read
- severity: medium
- fix: site/src/styles/api.css
- size: function
- cause: focus scrolling does not reserve space for sticky controls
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

<!-- done: 3 findings, files read: 10 -->
