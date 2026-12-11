## Turning on reduced motion removes a live demo's error message
- where: site/src/components/Live.tsx:104 (Live)
- scenario: On the three.js guide in a browser without WebGL, let the demo fail while reduced motion is off, then enable reduced motion while the stage is visible. The effect cleans up the failed run and empties the stage, but the failed state still hides Play and shows Run again. The reason for the failure should stay visible until a retry or a change of demo.
- evidence: read
- severity: low
- fix:
- size: function
- cause: error message lives in the run DOM while the controls use separate React state
- confidence: sure

## A relative Vite raw import breaks source rendering
- where: site/src/components/sourceFiles.ts:35 (resolve)
- scenario: Follow the site README's explainer and Source pattern and add `import example from './example.ts?raw'` to show the text of a neighboring TypeScript example. Vite supports that query and the source glob already contains `example.ts`, but the resolver searches for paths containing `?raw` and throws during the page build. It should include `example.ts` in the source listing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: Vite resource query treated as part of the file path
- confidence: sure

## Back navigation can restore a debug panel after it was turned off
- where: site/src/components/DebugPanel.astro:6 (component script)
- scenario: With the remembered panel enabled, open a guide without a panel query, navigate in the same tab to another page with `?panel=off`, then press Back in a browser that restores the first guide from its back-forward cache. The first guide restores its mounted panel even though the second page cleared the remembered setting. A queryless page should honor that setting again when restored.
- evidence: read
- severity: low
- fix:
- size: function
- cause: panel preference is read only when the page module evaluates
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 3 findings, files read: 7 -->
