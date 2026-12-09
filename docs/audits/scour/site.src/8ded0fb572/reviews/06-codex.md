## The documented rail-order pager omits Playground
- where: site/src/nav.ts:68 (reading)
- scenario: A reader follows the README's description of the pager as walking the rail in order and reaches Built on blits. Playground is the next rail link, but the pager ends because reading explicitly excludes it. The README and the declaration comment should identify Built on blits as the intended endpoint.
- evidence: read
- severity: low
- fix: site/README.md
- size: line
- cause: pager documentation predates the Playground exclusion
- confidence: sure

## Files read

site/src/layouts/Page.astro
site/src/nav.ts
<!-- done: 1 findings, files read: 2 -->
