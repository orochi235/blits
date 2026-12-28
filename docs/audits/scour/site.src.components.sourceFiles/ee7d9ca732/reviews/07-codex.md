## Fenced API documentation examples have no Copy button
- where: site/src/components/CopyCode.astro:50 (code-block setup)
- scenario: Open an API reference entry with a fenced example emitted by Doc.astro → the example is a plain `pre` containing `code`, so it gets no Copy button even though the signature next to it does and CopyCode promises a button on every code block.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: selector excludes unhighlighted documentation code
- confidence: sure

## Source can abort the page build on a CSS string that looks like an import
- where: site/src/components/sourceFiles.ts:94 (cssDependencies)
- scenario: A stylesheet reached through an explainer's CSS module contains a documentation label such as `.example::after { content: "@import './theme.css'"; }` → the browser treats the value as text, but Source tries to load `./theme.css` and throws if the file does not exist.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: import regex scans declaration strings
- confidence: sure

## Source omits stylesheets imported using uppercase CSS at-rules
- where: site/src/components/sourceFiles.ts:94 (cssDependencies)
- scenario: A CSS module shown under Source shares tokens via `@IMPORT "./tokens.css";` → CSS treats the at-rule name case-insensitively, but the drawer omits the imported stylesheet.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: case-sensitive CSS import matching
- confidence: sure

## Source tries to open package stylesheet imports as local files
- where: site/src/components/sourceFiles.ts:99 (cssDependencies)
- scenario: A CSS module reached through `@pg` loads the installed `@weasel-js/labkit/styles.css` via `@import "@weasel-js/labkit/styles.css";`, like the existing explainer kit's TypeScript stylesheet import → Vite can resolve the package stylesheet, but Source prepends `./`, searches for it next to the importing stylesheet, and fails to render the page.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: CSS package specifiers classified as relative paths
- confidence: likely

## Source accepts engine subpath imports that the explainer rules prohibit
- where: site/src/components/sourceFiles.ts:41 (dependencies)
- scenario: An explainer imports a public binding from `@msb235/blits/lean`, a subpath explicitly configured in the site → the package regex accepts it and Source builds the page, although HANDOFF.md requires explainer code to import blits only as `@msb235/blits` and identifies Source as the build check enforcing that rule.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: package matcher accepts prohibited blits subpaths
- confidence: sure

## A transient demo-module download failure leaves the demo disabled until a page reload
- where: site/src/components/Live.tsx:64 (Live)
- scenario: The page and Live island load, but the separate three.js demo chunk fails to download during a brief network interruption → after connectivity returns, the island still displays “This demo could not load” with an inert Play control. The Run again recovery path is available only after a module has loaded, so a reader cannot recover this demo from its controls.
- evidence: read
- severity: low
- fix: none
- size: design
- cause: module-load failure has no recovery path
- confidence: sure

A broad repository search inadvertently surfaced excerpts from historical audit records after the seven listed files had been read. No record was opened separately. That exposure limits the independence of this review.

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts
<!-- done: 6 findings, files read: 7 -->
