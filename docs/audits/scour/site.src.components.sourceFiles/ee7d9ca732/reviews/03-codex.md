## A failed demo import leaves a disabled Pause control on an empty stage
- where: site/src/components/Live.tsx:138 (Live)
- scenario: Open Get started with the normal motion preference and let the start-dom chunk fail to download, as when a connection drops during loading. The stage says the demo could not load, but the only control is an aria-disabled Pause button even though no demo is running. The load-error state should suppress playback controls, as the runtime-error state does.
- evidence: read
- severity: low
- fix: site/src/components/Live.test.ts
- size: line
- cause: playback controls ignore import failure
- confidence: sure

## A startup or runtime failure can take keyboard focus away from the demo
- where: site/src/components/Live.tsx:150 (Live)
- scenario: With reduced motion enabled, tab to Play on a demo whose renderer fails to start and press Space. The focused button is removed when the failure is observed and focus falls back to the document, even though Run again is available in the same control group. Move focus to Run again if the removed control held focus so the reader can retry from the keyboard.
- evidence: read
- severity: low
- fix: site/src/components/Live.test.ts
- size: function
- cause: focused control removed on failure
- confidence: sure

## API documentation examples get no Copy button
- where: site/src/components/CopyCode.astro:50 (code-block setup)
- scenario: Find the WebGPU adapter setup example in the reference documentation for GpuOptions.device. Doc.astro emits that fenced example as a plain pre containing code. The selector only enhances pre.astro-code and pre.api-sig, so the adjacent signature can be copied with a button while the example cannot.
- evidence: read
- severity: low
- fix: site/src/components/Doc.astro, site/src/styles/api.css
- size: line
- cause: selector excludes plain API doc blocks
- confidence: sure

## Back navigation can restore the debug panel after it was turned off
- where: site/src/components/DebugPanel.astro:8 (panel preference initialization)
- scenario: Enable the panel, navigate to Get started with no panel query, then follow a link to a different document with ?panel=off and go Back in a browser that restores Get started from its back-forward cache. The restored document retains the mounted panel even though the preference has been cleared. The documented off setting should apply on the restored queryless page as well.
- evidence: read
- severity: low
- fix:
- size: function
- cause: remembered setting only read on initial load
- confidence: sure

## The Source drawer can fail the site build on a supported brand asset import
- where: site/src/components/Source.astro:14 (raw source glob)
- scenario: Add the same import Page.astro uses for @brand/out/mark-panel.svg?url to an explainer that displays the mark, and render its Source drawer. Astro can resolve the asset as a URL, but the drawer only provides top-level brand JavaScript and TypeScript to the resolver. The build throws that the file is outside the permitted roots even though it is under brand. The drawer should handle the asset import without aborting page generation.
- evidence: read
- severity: medium
- fix: site/src/components/sourceFiles.ts, site/src/components/sourceFiles.test.ts
- size: function
- cause: runtime asset imports treated as required raw code
- confidence: sure

## Nested stylesheet imports are missing from the Source drawer
- where: site/src/components/sourceFiles.ts:92 (sourceFiles)
- scenario: An explainer uses an @pg component with a CSS module, as ScoreLanes already does, and the module imports a sibling stylesheet with CSS @import to share its tokens. The browser receives both stylesheets, but the drawer shows only the first because traversal stops at every CSS file. Its promise to show all files reached by relative import should cover the imported stylesheet too.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.test.ts
- size: function
- cause: CSS dependencies skipped
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 6 findings, files read: 7 -->
