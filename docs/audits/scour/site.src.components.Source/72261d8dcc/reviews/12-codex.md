## Enabling reduced motion removes a failed demo's error message while leaving its failed controls
- where: site/src/components/Live.tsx:105 (Live)
- scenario: On the Three.js guide with WebGL unavailable, let the failure message appear, then enable reduced motion without leaving the page. The effect tears down the run and removes the announced failure from the stage. The failed flag remains set, so the stage is blank with only Run again and no explanation. The stopped demo's error should remain visible until the reader retries or switches demos.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the failure message belongs to the run being torn down
- confidence: sure

## A relative directory import of the explainer root fails to find its index
- where: site/src/components/sourceFiles.ts:37 (resolve)
- scenario: Following the documented Source workflow, add an explainer at widgets/Main.tsx that imports a shared export from '../', with that export in src/explainers/index.ts. TypeScript resolves the directory entry, but Source builds the lookup '/index.ts' and throws during page rendering. It should look up 'index.ts' relative to the same root as the other files.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional slash before the directory index
- confidence: sure

## The live controls stay in failure mode after a demo recovers on its own
- where: site/src/components/Live.tsx:94 (Live)
- scenario: A GPU demo obtains a device but its WebGPU canvas context is unavailable, so startup fails and adds data-failed. If the device is subsequently lost and the GPU demo's device-loss handler rebuilds it successfully on the CPU, the failure cleanup removes data-failed. Live ignores that removal, leaving the recovered animation running without Pause or space-bar handling.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the observer only handles addition of the failure marker
- confidence: likely

## Source omits valid relative imports written as bare directory specifiers
- where: site/src/components/sourceFiles.ts:10 (dependencies)
- scenario: In the documented explainer workflow, put a shared export in widgets/index.ts and import it as a type from '.' in widgets/Main.tsx. TypeScript resolves the sibling index, but the source listing skips it because its relative-import check requires a slash. The listing should show the index and its relative dependencies.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the relative specifier check excludes dot and dot-dot
- confidence: sure

## A relative stylesheet can build in an explainer but make its Source page fail
- where: site/src/components/Source.astro:11 (text)
- scenario: Following the documented explainer workflow, give an explainer a colocated Widget.css and import it with import './Widget.css', as Astro's Vite pipeline allows. The component can load the stylesheet, but the Source reader indexes only TS and TSX, so the dependency walk throws and the MDX page cannot render. The relative file should be listed with the rest of the explainer source.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the raw source glob excludes valid relative asset imports
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 5 findings, files read: 7 -->
