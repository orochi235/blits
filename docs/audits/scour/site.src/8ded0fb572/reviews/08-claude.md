# Findings: site.src (Page.astro, nav.ts)

No defects found. Checked: every slug in `words`, `start`, `guides`, `examples` and `extra` has a page under
`site/src/pages/`; `reading` and `Pager.astro` agree with `Rail.astro` and with `trailingSlash: 'always'` in
`site/astro.config.mjs`; `playground` is left out of prev/next as the `reading` comment says; the canonical,
`og:url` and pagefind attributes behave correctly for the 404 page (`notFound`); `locus.astro` does not use `Page`, so
leaving it out of the sitemap doesn't conflict with Page's canonical link.

## Files read
site/src/layouts/Page.astro
site/src/nav.ts

<!-- done: 0 findings, files read: 2 -->
