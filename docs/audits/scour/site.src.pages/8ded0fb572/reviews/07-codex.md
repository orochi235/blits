## The no-script Locus redirect drops section bookmarks
- where: site/src/pages/locus.astro:12 (no-script redirect)
- scenario: Open the old `/blits/locus/#blend` bookmark with JavaScript disabled. The refresh navigates to `/blits/role/` at the top, even though the destination has a Blend section. The old bookmark should land on that section, as it does with JavaScript enabled.
- evidence: read
- severity: low
- fix: site/astro.config.mjs, site hosting redirect configuration
- size: design
- cause: fixed meta-refresh URL discards the incoming fragment
- confidence: sure

## A failed Playground import leaves a blank page
- where: site/src/pages/playground.astro:22 (Playground island)
- scenario: Load `/blits/playground/` with JavaScript enabled while a transient network error prevents the Playground bundle from loading. The client-only island has no fallback and the browser suppresses the `noscript` message, so the page has no Playground or loading failure message. It should show a recoverable error if the app cannot start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallback covers disabled JavaScript only
- confidence: sure

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/locus.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 2 findings, files read: 6 -->
