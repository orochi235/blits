## The Playground page blocks scrolling to clipped content
- where: site/src/pages/playground.astro:37 (global page styles)
- scenario: Open the Playground in a short viewport or zoom in while its JavaScript is still loading. The loading message wraps and can extend beyond the fixed-height body, but the root and body both hide overflow, so the rest of the message, including the reload instruction, cannot be reached by scrolling. The page should allow its fallback to scroll when it exceeds the viewport.
- evidence: read
- severity: low
- fix: site/src/pages/playground.astro
- size: line
- cause: unconditional root and body overflow suppression
- confidence: sure

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 1 findings, files read: 5 -->
