## The subpage lookup promises arrays for top-level pages that have none
- where: site/src/nav.ts:66 (under)
- scenario: A consumer iterating the exported start entries can read under[p.slug].length to count subpages. The lookup is declared to return an array for every string, but with the ordinary start entry the lookup returns undefined and .length throws. The type should require the undefined check that the rail and pager already perform.
- evidence: read
- severity: low
- fix:
- size: design
- cause: total record type for a partial lookup
- confidence: sure

## The skip link targets a main landmark that cannot receive focus
- where: site/src/layouts/Page.astro:63 (Page)
- scenario: A keyboard reader tabs to “Skip to the page” on the reference and activates it. The fragment can scroll to main and set the starting point for the next Tab, but main itself cannot receive focus, so assistive technology that follows keyboard focus has no focused content target to announce. The link should move focus to the main landmark on activation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: nonfocusable fragment target
- confidence: likely

## Files read
site/src/layouts/Page.astro
site/src/nav.ts
<!-- done: 2 findings, files read: 2 -->
