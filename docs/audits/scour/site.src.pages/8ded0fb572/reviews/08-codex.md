## The script-free Locus redirect drops old section links
- where: site/src/pages/locus.astro:12 (noscript redirect)
- scenario: Open `/blits/locus/#blend` with JavaScript disabled. The meta refresh navigates to `/blits/role/` without `#blend`, so the reader lands at the top instead of the Blend section. It also drops the query string that the scripted redirect preserves.
- evidence: read
- severity: low
- fix:
- size: design
- cause: Static refresh URL omits the incoming query and fragment.
- confidence: sure

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/locus.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 1 findings, files read: 6 -->
