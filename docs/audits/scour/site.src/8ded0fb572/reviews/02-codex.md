## The site search can return the custom 404 page
- where: site/src/layouts/Page.astro:60 (Page)
- scenario: Build the documentation and search for “reorganized,” a word in the custom error page. The 404 template uses Page and marks its error message as Pagefind content, so the search can offer the error document as a hit. The search index should include documentation pages and omit the fallback.
- evidence: read
- severity: low
- fix: site/src/pages/404.astro
- size: function
- cause: unconditional search indexing in the shared layout
- confidence: likely

## The reading sequence leads into Playground without a Previous link
- where: site/src/nav.ts:75 (reading)
- scenario: At the foot of Built on blits, follow “Next Playground.” The standalone Playground page omits the shared pager and supplies no “Previous Built on blits” link. The documented previous and next sequence should work in both directions at this boundary.
- evidence: read
- severity: low
- fix: site/src/pages/playground.astro
- size: function
- cause: standalone app included in the documentation pager sequence
- confidence: sure

## Files read

site/src/layouts/Page.astro
site/src/nav.ts

<!-- done: 2 findings, files read: 2 -->
