## The Locus redirect drops section anchors from old bookmarks
- where: site/src/pages/locus.astro:9 (meta refresh, also the fallback link at line 13)
- scenario: Open an old bookmark to `/blits/locus/#blend`. The refresh sends the browser to `/blits/role/` without the fragment, so it lands at the top of the page instead of the Blend section, which still exists at the new URL. The fallback link drops the fragment too.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed destination discards the source URL fragment
- confidence: sure

## The reference promises exports it omits
- where: site/src/pages/reference.astro:8 (Reference page description and lede at line 13)
- scenario: A reader comes from the patch-library guide to look up `checkPatch` or searches the reference for `shaderPatch`. The reference promises every blits export, but its generated index covers only the main entry point, so these public exports from `@msb235/blits/testing` and `@msb235/blits/gpu` are absent. The page should state the scope of the index or include those entry points.
- evidence: read
- severity: low
- fix:
- size: line
- cause: page copy describes a broader scope than the generated index
- confidence: sure

## The playground renders an empty page when JavaScript is disabled
- where: site/src/pages/playground.astro:19 (client-only Playground island)
- scenario: Open the Playground with JavaScript disabled. The island emits no server-rendered application and the page supplies no fallback content, so the visitor sees a blank page instead of an explanation that the playground requires JavaScript.
- evidence: read
- severity: low
- fix:
- size: line
- cause: client-only island has no fallback
- confidence: sure

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/locus.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 3 findings, files read: 6 -->
