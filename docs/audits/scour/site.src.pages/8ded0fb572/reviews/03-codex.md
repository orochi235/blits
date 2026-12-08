## The old Locus URL drops the debug panel setting during the redirect
- where: site/src/pages/locus.astro:9 (meta refresh)
- scenario: A reader who has enabled the panel opens an old `/blits/locus/?panel=off` link → both the automatic redirect and the fallback link drop the query, so Role reads the remembered setting and opens the panel instead of turning it off.
- evidence: read
- severity: low
- fix: site/src/pages/locus.astro
- size: function
- cause: fixed redirect destination discards query
- confidence: sure

## The Playground renders a blank page when JavaScript is disabled
- where: site/src/pages/playground.astro:19 (Playground island)
- scenario: A reader opens Playground with JavaScript disabled → the client-only island renders no app and the page provides no visible fallback, leaving the reader without an explanation or a link back to the docs.
- evidence: read
- severity: low
- fix: site/src/pages/playground.astro
- size: line
- cause: client-only island has no fallback
- confidence: sure

## Reference promises every export but leaves out public subpath exports
- where: site/src/pages/reference.astro:12 (Reference lede)
- scenario: A reader follows the Engine page's `@msb235/blits/gpu` example and filters Reference for `shaderPatch` → the filter reports no match even though it is a public blits export and the Reference page promises coverage of every export. The TypeDoc build reads only `src/index.ts`, so GPU and testing subpath exports never reach the index.
- evidence: read
- severity: low
- fix: site/src/pages/reference.astro
- size: line
- cause: page copy overstates the generated reference's scope
- confidence: sure

## Files read
site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/locus.astro
site/src/pages/playground.astro
site/src/pages/reference.astro
<!-- done: 3 findings, files read: 6 -->
