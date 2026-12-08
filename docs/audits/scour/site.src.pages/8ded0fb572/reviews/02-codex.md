## The Locus redirect drops bookmarks to sections that still exist on Role
- where: site/src/pages/locus.astro:9 (redirect and fallback link)
- scenario: Open an old `/blits/locus/#blend` bookmark → the meta refresh goes to `/blits/role/` at the top, even though the new page still has a Blend section with the same anchor. The fallback link also drops the fragment. A query such as `?panel` is dropped as well.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: fixed redirect target omits the incoming query and fragment
- confidence: sure

## The Playground page shows a blank body with JavaScript disabled
- where: site/src/pages/playground.astro:19 (Playground island)
- scenario: Follow the Playground link with JavaScript disabled → the client-only island and debug panel render no visible content, so the visitor gets neither the playground nor an explanation or a way back to the docs. The page should explain that the playground needs JavaScript and provide a route back.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: client-only page has no visible fallback
- confidence: sure

## Site search can send visitors to the not-found page
- where: site/src/pages/404.astro:6 (Page layout invocation)
- scenario: Search the built site for “reorganized” → the 404 document's recovery copy is eligible for indexing because the page uses the shared layout's `data-pagefind-body` and supplies no exclusion. A match leads to the error document instead of helping the visitor find a real page.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: error page content is included in the searchable body
- confidence: likely

## Files read

site/src/pages/404.astro
site/src/pages/changelog.astro
site/src/pages/guides/index.astro
site/src/pages/locus.astro
site/src/pages/playground.astro
site/src/pages/reference.astro

<!-- done: 3 findings, files read: 6 -->
