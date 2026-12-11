## Switching demo files carries the previous demo's pause into the new run
- where: site/src/components/Live.tsx:40 (Live)
- scenario: A React caller changes `of` from `guides/frame-loop.ts` to `guides/in-order.ts` after the reader pauses the first demo, with reduced motion off → the new file loads and starts held because the figure keeps its previous pause state and the stage keeps `data-held`. The new demo should open with its own playback state, as it does on a fresh mount.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx
- size: function
- cause: pause state survives file changes
- confidence: sure

## Back restores an enabled debug panel after it was switched off
- where: site/src/components/DebugPanel.astro:7 (panel preference initialization)
- scenario: Enable the panel with `?panel`, follow a normal site link, then visit another page with `?panel=off`. Use Back to restore the ordinary URL from the browser's back-forward cache → the old panel is still mounted even though the remembered preference is now off. The restored page should honor the current preference.
- evidence: read
- severity: low
- fix: site/src/components/DebugPanel.astro
- size: function
- cause: one-time preference read and discarded panel cleanup
- confidence: sure

## A GPU demo that recovers can remain stuck in the failed controls
- where: site/src/components/Live.tsx:95 (Live)
- scenario: On a GPU demo such as Threshold wipe, a draw setup throws during device loss after the loss callback is registered → the inner demo marks the stage failed. The device-loss callback in `site/src/live/gpu-demo.ts` tears down that inner demo and mounts a fresh one. If the new run succeeds, it removes the failure marker and draws again, but Live retains the failed state and leaves only Run again. Pause and Space should work again after recovery.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx
- size: line
- cause: failure observer ignores attribute removal
- confidence: likely

## Query-suffixed imports of local TypeScript files break the source panel
- where: site/src/components/sourceFiles.ts:34 (resolve)
- scenario: An explainer imports a relative TypeScript file as text with Vite's `import example from './example.ts?raw'` → the explainer can load it, but Source looks for a filename ending in `?raw`, fails to find it in the raw-file glob, and aborts page rendering. The listing should follow the underlying `example.ts` file.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: module query treated as part of the filesystem path
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 4 findings, files read: 7 -->
