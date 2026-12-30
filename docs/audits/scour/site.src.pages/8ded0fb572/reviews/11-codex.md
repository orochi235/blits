## The embedded Playground can clip controls outside a narrow viewport
- where: site/src/pages/playground.astro:37 (global page styles)
- scenario: Open Playground on a phone with a 390 CSS pixel viewport. Its split layout requests a 560 px minimum for the main pane and 280 px for the side pane. The page hides horizontal overflow at both the root and body, so controls beyond the viewport can be clipped without a page scrollbar to reach them.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/Layout.tsx, apps/playground/src/app/Layout.module.css
- size: design
- cause: viewport overflow hidden around minimum-width panes
- confidence: likely

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 1 findings, files read: 5 -->
