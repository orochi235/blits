## The documented reading order includes a page the pager skips
- where: site/src/nav.ts:68 (`reading`)
- scenario: Follow the rail order as documented to Built on blits and look for Next to reach Playground, the last rail entry. There is no Next link because `reading` deliberately filters out Playground. The source comment and site README should describe the actual stopping point.
- evidence: read
- severity: low
- fix: site/README.md
- size: line
- cause: reading-order documentation predates the Playground exclusion
- confidence: sure

## Files read
site/src/layouts/Page.astro
site/src/nav.ts

<!-- done: 1 findings, files read: 2 -->
