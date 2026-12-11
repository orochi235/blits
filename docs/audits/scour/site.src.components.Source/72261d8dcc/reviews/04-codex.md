## A startup error vanishes when reduced motion is enabled
- where: site/src/components/Live.tsx:96 (Live run effect)
- scenario: On the three.js guide with WebGL unavailable, let the demo fail to start and then enable reduced motion while its stage is visible. The effect tears down because `allowed` becomes false. The stop callback removes the WebGL error and clears `data-failed`, while its observer is already disconnected and `failedFile` still names the current demo. The UI therefore leaves an empty stage with just Run again. The observed startup error should stay visible until a retry or a different file replaces it.
- evidence: read
- severity: medium
- fix: site/src/components/Live.tsx
- size: function
- cause: error message tied to demo teardown while failure state persists
- confidence: sure

## Pausing one file leaves the replacement file paused
- where: site/src/components/Live.tsx:40 (Live)
- scenario: In the file replacement sequence exercised by `site/src/components/Live.test.ts`, pause `guides/frame-loop.ts` and rerender the same Live component with `guides/debugging.ts` while reduced motion is off. The new run inherits the old `paused` state and the stage retains `data-held`, so its loop starts held and the control reads Play. The pause should hold the run it was applied to and the replacement file should start with its own playback state.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx
- size: function
- cause: manual hold shared across file identities
- confidence: sure

## Files read
site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 2 findings, files read: 7 -->
