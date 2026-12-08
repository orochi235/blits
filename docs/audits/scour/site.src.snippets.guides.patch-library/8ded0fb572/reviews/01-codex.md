## The host example never advances the pulse on the mix clock
- where: site/src/snippets/guides/patch-library/app.ts:15 (module setup)
- scenario: A reader supplies the lamps and follows the example, probing the mix as the pointer moves → touch invalidates the sampled inputs, but there is no frame sync, so the looping pulse stays at phase zero. Each frame should sync the mix with its timestamp before probing.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: missing frame sync
- confidence: sure

## The host example omits history for debugger scrubbing
- where: site/src/snippets/guides/patch-library/app.ts:14 (module setup)
- scenario: A reader runs the named mix and opens the debug panel after it has advanced → the example leaves history to the ambient registry fallback, so an app without that fallback has no tape to scrub. CLAUDE.md requires the example to enable mix history.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: missing history option
- confidence: sure

## Files read

site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts

<!-- done: 2 findings, files read: 3 -->
