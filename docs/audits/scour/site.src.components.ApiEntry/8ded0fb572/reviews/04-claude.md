# Findings: site.src.components.ApiEntry

## The `/` filter shortcut never fires on keyboard layouts where `/` needs Shift
- where: site/src/components/ApiIndex.astro:60 (keydown listener)
- scenario: on a German QWERTZ or French AZERTY layout, `/` is typed as Shift+7 or Shift+`:`, so the event arrives with `key === '/'` and `shiftKey === true`. The `!ev.shiftKey` guard rejects it, so the filter the placeholder advertises ("Filter  /") never gets focus. The check should drop the Shift test, because `ev.key` already names the produced character.
- evidence: read
- severity: medium
- size: line
- cause: modifier check on a produced character
- confidence: sure

## A filter value the browser restores is shown but never applied
- where: site/src/components/ApiIndex.astro:135 (script tail)
- scenario: type "seek" in the filter, follow a link off the reference page, then come back with Back when the page is not served from the back/forward cache, or reload in Firefox. The browser restores "seek" into the `.api-filter` input but fires no `input` event. The script runs `apply` only from `order('az')`, so in By concept order every export stays visible under a box that says "seek". The tail should call `apply(filter.value)` unconditionally.
- evidence: read
- severity: low
- size: line
- cause: initial state not derived from restored input
- confidence: likely

## Search result titles are inserted into innerHTML unescaped
- where: site/src/components/Search.astro:79 (input listener)
- scenario: Pagefind's `meta.title` is plain text taken from the page, so a title containing `<` or `&` (for example a heading that names a generic like `Voice<T>`) is parsed as markup, and the text is mangled or dropped from the results list. `h.url` is interpolated into the `href` attribute the same way. Only `excerpt` is meant to be HTML.
- evidence: read
- severity: low
- size: line
- cause: text interpolated into HTML string
- confidence: likely

## Files read
site/src/components/ApiEntries.astro
site/src/components/ApiEntry.astro
site/src/components/ApiIndex.astro
site/src/components/Badge.astro
site/src/components/Doc.astro
site/src/components/Parts.astro
site/src/components/Rail.astro
site/src/components/Rows.astro
site/src/components/Search.astro
site/src/components/Sig.astro

<!-- done: 3 findings, files read: 10 -->
