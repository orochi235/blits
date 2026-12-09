## The Locus redirect drops the debug-panel setting
- where: site/src/pages/locus.astro:10 (inline redirect)
- scenario: Open a bookmark at `/blits/locus/?panel#blend` in a fresh browser profile. The redirect reaches `/blits/role/#blend` without the query, so DebugPanel sees neither an explicit setting nor a remembered one and stays closed. The destination should receive the bookmark's panel setting.
- evidence: read
- severity: low
- fix: site/src/pages/locus.astro
- size: line
- cause: redirect copies the fragment but drops the query string
- confidence: sure

## The no-script Locus redirect loses working section links
- where: site/src/pages/locus.astro:12 (noscript meta refresh)
- scenario: Open an old `/blits/locus/#blend` bookmark with JavaScript disabled. The refresh sends the reader to the top of Role even though that page still has a `#blend` section. The old link should reach that section.
- evidence: read
- severity: low
- fix: site/src/pages/locus.astro
- size: design
- cause: static refresh target omits the incoming fragment
- confidence: sure

## The Playground goes blank when its client bundle fails to load
- where: site/src/pages/playground.astro:19 (Playground fallback and client-only mount)
- scenario: Load the page with scripting enabled while the Playground module request fails, for example during a brief connection loss after the HTML has arrived. The client-only island never renders, and the noscript message is suppressed because scripting is enabled, leaving a blank page with no indication of what failed or how to retry.
- evidence: read
- severity: low
- fix: site/src/pages/playground.astro
- size: function
- cause: the only fallback tests whether scripting is enabled rather than whether the island mounted
- confidence: sure

## The reference introduction promises live examples and API sections that some concept pages lack
- where: site/src/pages/reference.astro:13 (reference introduction)
- scenario: Follow the introduction's directions to see the Engine entries below a live explainer. Engine renders the entries with prose and code samples and has no live explainer. Time has live explainers, but its Reference section sends readers to Mix and Patch state because no exports are filed under Time.
- evidence: read
- severity: low
- fix: site/src/pages/reference.astro
- size: line
- cause: uniform description of concept pages with different contents
- confidence: sure

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/locus.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 4 findings, files read: 6 -->
