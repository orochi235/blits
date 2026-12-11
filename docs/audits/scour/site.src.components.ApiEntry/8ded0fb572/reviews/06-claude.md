# Findings: site.src.components.ApiEntry

## The `/` shortcut to the export filter never fires on keyboard layouts where `/` takes Shift
- where: site/src/components/ApiIndex.astro:65 (keydown listener)
- scenario: On a German, Spanish, Swiss or Nordic layout, typing `/` means pressing Shift+7, which gives `ev.key === '/'` with `ev.shiftKey === true`. The `!ev.shiftKey` guard rejects that, so the filter never takes focus, even though its placeholder `Filter  /` advertises the key. It should test `ev.key` alone, or ignore Shift when the key is `/`. The other modifiers already exclude real shortcuts.
- evidence: read
- severity: medium
- size: line
- cause: modifier guard checks Shift on a character key
- confidence: sure

## A filter value the browser restores is applied in A–Z order but ignored in By concept order
- where: site/src/components/ApiIndex.astro:133 (startup: `order('az')` / `mark()`)
- scenario: Type `seek` in the filter, follow a link to another page, then press Back. When the page isn't served from the back-forward cache, the browser puts `seek` back in the `<input type="search">` without firing `input`. In By concept order (the default), startup never calls `apply`, so the box reads `seek` while every export is shown. In A–Z order, `order('az')` runs `apply(filter.value)` and the list is filtered. Startup should call `apply(filter?.value ?? '')` whichever order is stored, so the two paths agree.
- evidence: read
- severity: low
- size: line
- cause: startup applies the filter only on the A–Z path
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

<!-- done: 2 findings, files read: 10 -->
