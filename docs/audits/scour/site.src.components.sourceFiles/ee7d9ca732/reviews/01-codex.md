## API documentation examples have no Copy button
- where: site/src/components/CopyCode.astro:50 (code-block setup)
- scenario: Open the GPU API reference and find the fenced usage example from the JSDoc in src/gpu/engine.ts. Doc.astro renders it as a plain pre containing code, so it has no Copy button even though the same page's API signatures and the guides' examples have one.
- evidence: read
- severity: low
- fix: site/src/components/Doc.astro
- size: line
- cause: the selector recognizes highlighted blocks and signatures only
- confidence: sure

## A supported brand asset import can make an explainer page fail to build
- where: site/src/components/Source.astro:13 (raw source glob)
- scenario: An explainer imports the site's existing `@brand/out/mark-panel.svg?url` for an image, using the same typed Vite import as Page.astro. The explainer module can load the asset, but opening its page now fails during Source rendering because sourceFiles follows the alias and the raw glob has no SVG or nested brand files.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: import discovery follows asset imports outside the raw source inventory
- confidence: sure

## JSX specifiers can show a different module than the explainer imports
- where: site/src/components/sourceFiles.ts:72 (resolve)
- scenario: An explainer imports `./chart.jsx` with `chart.tsx` providing the renderer and a sibling `chart.ts` providing chart data. TypeScript substitutes `.tsx` for the `.jsx` import, but Source tries the sibling `.ts` first, shows the data module, and omits the renderer and its imports.
- evidence: read
- severity: low
- size: line
- cause: JS and JSX specifiers share the same substitution order
- confidence: sure

## Source describes brand and playground dependencies as site files
- where: site/src/components/Source.astro:43 (dependency note)
- scenario: Open Source on the home page. The note says all dependency listings are files from the site, but the list includes `brand/hues.js` from the repository's brand directory. An explainer using the shared timeline also lists code from the playground under the same note.
- evidence: read
- severity: low
- size: line
- cause: the note predates dependencies outside the site
- confidence: sure

## Enabling reduced motion clears an existing demo error while leaving its retry button
- where: site/src/components/Live.tsx:103 (Live run effect cleanup)
- scenario: Open the three.js guide with WebGL unavailable and wait for the startup alert. Turn on reduced motion while the demo is still in view. The stage clears the alert and continues showing Run again, leaving a blank stage with no explanation of the failure. The failure message should remain available until the reader retries.
- evidence: read
- severity: low
- size: function
- cause: the failure message belongs to the run being disposed while retry state survives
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
