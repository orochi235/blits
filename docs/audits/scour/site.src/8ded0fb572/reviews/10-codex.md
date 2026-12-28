## The skip link scrolls to main content without moving focus to it
- where: site/src/layouts/Page.astro:63 (Page)
- scenario: On the Get started page, activate “Skip to the page” using the keyboard → the browser scrolls to the fragment, but the main landmark cannot receive focus. A screen reader following DOM focus has no focused destination in the page content. The main landmark should receive focus on activation and stay out of the normal Tab order.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fragment target is not focusable
- confidence: likely

## The child-page lookup promises entries for sections with no children
- where: site/src/nav.ts:66 (under)
- scenario: A navigation consumer rendering a child count reads `under[start[0].slug].length` for the existing Get started section → the declared record types the lookup as an array, but it returns undefined and the read throws. The type should require handling absent sections, as the rail and pager already do.
- evidence: read
- severity: low
- fix:
- size: design
- cause: total record type for a partial lookup
- confidence: sure

## Files read

site/src/layouts/Page.astro
site/src/nav.ts

<!-- done: 2 findings, files read: 2 -->
