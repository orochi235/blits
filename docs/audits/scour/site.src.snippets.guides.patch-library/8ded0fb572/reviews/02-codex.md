## The rendered app listing omits its imports
- where: site/src/snippets/guides/patch-library/app.ts:5 (module scope)
- scenario: A reader supplies a lamp array and copies the rendered host example → it starts at `interface Pose extends GlowPose` and fails to resolve `GlowPose`, `kit`, `mix`, and the imported patches. The listing should show the imports alongside the example.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the listing cutoff hides the imports with the checker-only declaration
- confidence: sure

## The host example never advances the pulse
- where: site/src/snippets/guides/patch-library/app.ts:15 (module scope)
- scenario: A reader wires up pose rendering using the shown setup → the pulse starts at phase zero and stays there because the example never calls `sync(now)`. Pointer motion invalidates cached probes but leaves the pulse clock unchanged. The example should show the mix syncing each frame, as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no frame sync for the mix
- confidence: sure

## The host example omits history required for panel seeking
- where: site/src/snippets/guides/patch-library/app.ts:14 (module scope)
- scenario: A reader runs the host example as a demo and tries to seek the named mix backward in the debug panel → the mix has no tape to seek through. CLAUDE.md requires demo mixes to enable history so the panel can seek them.
- evidence: read
- severity: low
- fix:
- size: line
- cause: no history option on the mix
- confidence: sure

## Remounting the host example accumulates global pointer listeners
- where: site/src/snippets/guides/patch-library/app.ts:18 (pointermove callback)
- scenario: A reader uses the setup in a screen that can be mounted and unmounted → every mount registers an anonymous window listener that continues to hold its old host and mix and receives later pointer events. Teardown should remove that mount's listener.
- evidence: read
- severity: low
- fix:
- size: function
- cause: global listener has no teardown
- confidence: sure

## Files read

site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts

<!-- done: 4 findings, files read: 3 -->
