## The Playground's loading instructions can be clipped with no way to scroll
- where: site/src/pages/playground.astro:37 (global page styles)
- scenario: Open the Playground while its JavaScript is still downloading, in a short browser window at high page zoom. At a 160-by-60 CSS-pixel viewport, the loading paragraph wraps to several lines and extends past the bottom. Both the document and body hide overflow, so the reader cannot scroll to the reload instruction. The fallback should remain readable before the full-screen app mounts.
- evidence: read
- severity: low
- size: line
- cause: application overflow lock also applies to the startup fallback
- confidence: sure

## Astro can extract the rule that hides the loading message from its noscript guard
- where: site/src/pages/playground.astro:20 (Playground page template)
- scenario: Visit with JavaScript enabled and the Playground bundle delayed. The rule intended to hide the loading paragraph only when scripting is disabled is written as a regular Astro style block. Astro processes regular component styles for the page, so the rule can apply even with scripting enabled and leave the loading state blank. The conditional rule should be emitted inside the noscript element.
- evidence: read
- severity: medium
- size: line
- cause: conditional stylesheet lacks Astro's inline directive
- confidence: likely

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 2 findings, files read: 5 -->
