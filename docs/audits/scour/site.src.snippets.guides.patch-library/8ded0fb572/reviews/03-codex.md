## The published app example omits its required imports
- where: site/src/snippets/guides/patch-library/app.ts:5 (module setup)
- scenario: Copy the app listing into a module next to glow.ts and supply the app's lamps array. The listing starts at the Pose declaration because Listing.astro cuts at the separator, so kit, mix, sum, and the glow exports are unresolved. The listing should show how to import those names.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: snippet separator hides the imports along with the ambient declaration
- confidence: sure

## The app example cues a looping pulse without advancing the mix
- where: site/src/snippets/guides/patch-library/app.ts:15 (module setup)
- scenario: Use the app example as the setup for lamps that are probed on browser frames. Neither setup nor the pointer handler calls sync, so reads stay at the initial phase and the 1600 ms pulse does not animate. Each frame should sync the mix before probing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing mix synchronization
- confidence: sure

## The example mix leaves history out of its options
- where: site/src/snippets/guides/patch-library/app.ts:14 (module setup)
- scenario: Run the app example without a registry history default and try to seek the lamps mix. The mix has no tape for seeking, although CLAUDE.md requires site examples to configure history for panel scrubbing.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing history and tape configuration
- confidence: sure

## The global pointer listener outlives the lamps mix
- where: site/src/snippets/guides/patch-library/app.ts:18 (pointermove callback)
- scenario: Use the setup in a mountable view and close the mix when the view unmounts. The anonymous global listener remains registered and retains the mix and host. Later pointer moves still call touch on the closed mix. Teardown should remove the listener.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: global registration has no matching teardown
- confidence: sure

## Files read

site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts

<!-- done: 4 findings, files read: 3 -->
