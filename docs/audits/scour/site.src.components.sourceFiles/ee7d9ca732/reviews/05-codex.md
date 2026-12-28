## The source viewer can show a different module from the one the explainer runs
- where: site/src/components/sourceFiles.ts:76 (resolve)
- scenario: An explainer imports an existing `./chart.js` beside a typechecked `chart.ts` during a JS-to-TS migration. Vite loads the explicit JavaScript file when it exists, while the source viewer chooses the TypeScript sibling first and follows that sibling's imports. An extensionless import can make the same wrong choice because the viewer tries TypeScript before JavaScript.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: module candidate order differs from the site bundler
- confidence: likely

## The source viewer treats CSS string content as a stylesheet import
- where: site/src/components/sourceFiles.ts:94 (cssDependencies)
- scenario: An explainer stylesheet uses `code::before { content: '@import "theme.css"'; }` to show CSS syntax. This is valid CSS with no import, but opening the explainer page's source requires resolving a nonexistent theme.css and fails page generation.
- evidence: read
- severity: low
- fix:
- size: function
- cause: matching import text without tracking CSS strings
- confidence: sure

## Uppercase CSS import rules disappear from the source viewer
- where: site/src/components/sourceFiles.ts:94 (cssDependencies)
- scenario: An explainer stylesheet writes `@IMPORT "./theme.css";`. CSS accepts the case-insensitive at-rule, but the source viewer silently omits theme.css and everything that stylesheet imports.
- evidence: read
- severity: low
- fix:
- size: line
- cause: case-sensitive at-rule matching
- confidence: sure

## Copy buttons are missing from fenced API documentation examples
- where: site/src/components/CopyCode.astro:50 (code block initialization)
- scenario: Render a fenced example in an API entry through Doc.astro. It emits a plain `pre` containing `code`, and the copy initializer skips it even though it adds buttons to the highlighted examples and signatures alongside it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: selector omits the API prose renderer's code blocks
- confidence: sure

## Back navigation can show the panel on a URL that explicitly turns it off
- where: site/src/components/DebugPanel.astro:64 (pageshow listener)
- scenario: Open a guide with `?panel=off`, follow a link to a page that enables it with `?panel`, and go Back. A back-forward cache restore opens the panel on the original `?panel=off` URL by reading the newer preference. Loading that same URL afresh leaves the panel off.
- evidence: read
- severity: low
- fix:
- size: line
- cause: restored pages skip the URL override used at initialization
- confidence: sure

## A failed demo download leaves a Pause control for a demo that never starts
- where: site/src/components/Live.tsx:168 (Live)
- scenario: Reload the examples page after deployment with a cached entry that points at a demo chunk that has been removed. When the import rejects, the stage shows “This demo could not load,” but with ordinary motion preferences the tab-focusable control still reads “Pause.” It cannot pause anything. A load error should replace the playback state in the controls.
- evidence: read
- severity: low
- fix:
- size: function
- cause: playback control state ignores module load failure
- confidence: sure

## Raw text imports are followed as executable dependency graphs
- where: site/src/components/sourceFiles.ts:68 (resolve)
- scenario: An explainer imports `./sample.ts?raw` to show the text of a standalone example that contains `import './helper'`. Vite provides the text without resolving helper. The source viewer strips the query and then traverses sample.ts as a module, so a helper absent from the source viewer's allowed roots makes the explainer page fail to build.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stripping the raw query loses how the imported file is consumed
- confidence: sure

<!-- A broad repository search after the initial file read inadvertently surfaced excerpts from archived audits. The load-error control was identified before that search. -->

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 7 findings, files read: 7 -->
