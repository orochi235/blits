## The live demo's Pause control leaves the mix rate unchanged
- where: site/src/components/Live.tsx:66 (Live)
- scenario: On Get started, press Pause on the DOM demo → Live sets a hold attribute and the loop stops calling sync, while the mix retains its playing rate. The control should pause ordinary demos through the mix rate as required by CLAUDE.md. Suspending sync is reserved for whole-mix scrubbing, where a rate change could interfere with replay.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts, site/src/live/demo.ts, site/src/live/start-dom.ts
- size: design
- cause: playback control only signals a host loop hold
- confidence: sure

## Code block copy results are not announced to screen readers
- where: site/src/components/CopyCode.astro:51 (copyOnClick caller)
- scenario: Activate Copy on a source listing using a screen reader with clipboard access denied → only the focused button's label changes to Select and copy for 1.5 seconds. A label change is not a live status announcement, so the result can go unheard. Inline copy buttons already publish the same results in a status region.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: code block buttons update only their own label
- confidence: sure

## Source listings omit lazily imported explainer files
- where: site/src/components/sourceFiles.ts:10 (dependencies)
- scenario: An explainer loads a companion with `await import('./Controls')` → the explainer can load Controls.tsx at runtime, but the Source disclosure omits the companion and its dependencies. A static import of the same module includes those files.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dependency scan only visits top-level import and export declarations
- confidence: sure

## Source listings omit dependencies referenced with TypeScript import types
- where: site/src/components/sourceFiles.ts:10 (dependencies)
- scenario: An explainer declares `type Props = import('./controls').Props` with Props in controls.ts → the Source disclosure omits controls.ts, although the equivalent `import type { Props } from './controls'` includes it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dependency scan skips import type expressions
- confidence: sure

## A JavaScript extension in a relative import breaks the Source disclosure for a TypeScript file
- where: site/src/components/sourceFiles.ts:28 (resolve)
- scenario: An explainer imports `./controls.js` with controls.ts as the implementation → TypeScript and Vite resolve the import, but the Source disclosure throws during page rendering because it probes controls.js and controls.js.ts without trying controls.ts.
- evidence: read
- severity: low
- fix:
- size: function
- cause: resolver appends extensions without TypeScript extension substitution
- confidence: likely

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 5 findings, files read: 7 -->
