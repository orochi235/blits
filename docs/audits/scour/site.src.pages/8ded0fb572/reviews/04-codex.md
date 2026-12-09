## The Locus redirect drops the debug-panel setting
- where: site/src/pages/locus.astro:10 (inline redirect)
- scenario: Open a legacy bookmark at /blits/locus/?panel#blend with no saved panel preference. The redirect lands at /blits/role/#blend, so DebugPanel never receives the explicit request to open and remember the panel. With a saved preference, ?panel=off is likewise ignored.
- evidence: read
- severity: low
- fix: site/src/pages/locus.astro
- size: line
- cause: redirect copies the fragment but discards the query
- confidence: sure

## The no-script Locus redirect loses section deep links
- where: site/src/pages/locus.astro:12 (noscript refresh)
- scenario: Open /blits/locus/#blend with scripts disabled. The refresh sends the reader to /blits/role/ at the top, while the script-enabled path lands on the retained Blend section.
- evidence: read
- severity: low
- fix: site/src/pages/locus.astro, site/src/pages/role.mdx
- size: design
- cause: the meta refresh has a fixed destination without a fragment
- confidence: sure

## The Reference introduction promises a matching API section for every concept
- where: site/src/pages/reference.astro:13 (Reference introduction)
- scenario: A reader follows the introduction's directions and opens Engine for the same entries shown in Reference under a live explainer. The Engine page renders API entries after static prose and code samples, with no live explainer. A reader who opens Time instead finds a live explainer and links to entries filed on other pages, with no Time entries in the Reference.
- evidence: read
- severity: low
- fix: site/src/pages/reference.astro
- size: line
- cause: the introduction describes a page structure that only some concepts use
- confidence: sure

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/locus.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 3 findings, files read: 6 -->
