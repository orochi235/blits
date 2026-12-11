## The Locus redirect forwards the old title anchor to a missing target
- where: site/src/pages/locus.astro:10 (inline redirect)
- scenario: Open an old bookmark at `/blits/locus/#locus`, which targeted the former page’s `# Locus` heading. The redirect lands at `/blits/role/#locus`, where there is no such anchor. The bookmark should reach the renamed Role heading at `#role`.
- evidence: read
- severity: low
- fix: site/src/pages/role.mdx (if preserving the old ID in the destination)
- size: line
- cause: unchanged fragment after a heading rename
- confidence: sure

## The slashless Locus URL redirects outside the deployed site base
- where: site/src/pages/locus.astro:10 (inline redirect, also fallback targets at lines 12 and 16)
- scenario: Open `/blits/locus#blend` on the repository’s built-site smoke server with `BLITS_SITE_BASE=/blits/`. Its `fileAt` serves `locus/index.html` directly for the slashless request. The browser resolves `../role/` to `/role/`, which the same server rejects as outside the site base. The bookmark should reach `/blits/role/#blend`.
- evidence: read
- severity: low
- fix:
- size: line
- cause: redirect destination assumes a trailing slash
- confidence: sure

## The Playground leaves a blank page if its client bundle fails to load
- where: site/src/pages/playground.astro:19 (Playground island and fallback)
- scenario: Open Playground with JavaScript enabled when a reload of the app module fails, for example after reconnecting on a flaky connection that interrupted the asset request. The `client:only` island renders no app on the server and the `noscript` message is hidden, so the page shows a blank body with no way to tell it failed. A visible startup fallback should remain available until the app mounts.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the fallback only covers disabled JavaScript
- confidence: sure

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/locus.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 3 findings, files read: 6 -->
