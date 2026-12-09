## The directly served 404 document remains eligible for external indexing
- where: site/src/layouts/Page.astro:40 (Page layout)
- scenario: Request the built `/404.html` directly. The repository's static smoke server returns HTTP 200 for an existing file, so a crawler can receive the error document as a successful page. The `notFound` flag removes its canonical URL and suppresses Pagefind indexing, but the HTML gives external crawlers no `noindex` directive.
- evidence: read
- severity: low
- fix: site/src/layouts/Page.astro
- size: line
- cause: missing robots directive on the not-found layout
- confidence: sure

## Files read

site/src/layouts/Page.astro
site/src/nav.ts

<!-- done: 1 findings, files read: 2 -->
