## The shared layout includes the 404 page in site search
- where: site/src/layouts/Page.astro:60 (Page)
- scenario: After a production build, search for "reorganized". The 404 template uses Page and its error copy is eligible for Pagefind indexing, so search can send the reader to an error page. The error page should be excluded from the search corpus.
- evidence: read
- severity: low
- fix: site/src/pages/404.astro
- size: line
- cause: unconditional Pagefind body marker on a layout shared by error pages
- confidence: sure

## The shared layout emits a canonical URL for the 404 page
- where: site/src/layouts/Page.astro:29 (Page)
- scenario: Build the deployed site with its configured origin. The 404 template uses Page, so its generated HTML advertises an error URL as the canonical page and as the Open Graph URL. A missing-page response should omit those tags.
- evidence: read
- severity: low
- fix: site/src/pages/404.astro
- size: function
- cause: canonical metadata applied unconditionally to the error template
- confidence: sure

## The focused skip link overlaps the rail's home link
- where: site/src/layouts/Page.astro:57 (Page)
- scenario: On a desktop page, Tab to "Skip to the page". The focused link is positioned at the rail's upper left with no stacking priority. The later sticky Rail paints its home logo over the same area, and the logo's pointer-active pseudo-element can receive a click intended for the skip link. The focused skip link should appear above the rail and receive the click.
- evidence: read
- severity: low
- fix: site/src/styles/site.css
- size: line
- cause: overlapping positioned links without a stacking priority for the focused skip link
- confidence: likely

## The reading order leads into a page with no Previous link
- where: site/src/nav.ts:57 (reading, via extra)
- scenario: Open Built on blits and follow Next to Playground. The standalone Playground page mounts the app without Pager, so there is no Previous link back to Built on blits even though both pages participate in the documented reading order.
- evidence: read
- severity: low
- fix: site/src/pages/playground.astro
- size: function
- cause: standalone app route included in the documentation pager sequence
- confidence: sure

## Files read

site/src/layouts/Page.astro
site/src/nav.ts

<!-- done: 4 findings, files read: 2 -->
